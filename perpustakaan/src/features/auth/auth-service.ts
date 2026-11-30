import { supabase } from "@/lib/supabase";
import type { UserProfile } from "@/features/auth/types";

const usernamePattern = /^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$/;

const readErrorDetails = (error: unknown) => {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  let code = "";

  if (typeof error === "object" && error !== null && "code" in error) {
    const candidate = error.code;
    if (typeof candidate === "string" && /^[a-z0-9_-]{1,64}$/i.test(candidate)) {
      code = candidate;
    }
  }

  return { message, code };
};

const readHttpStatus = (error: unknown) => {
  if (typeof error !== "object" || error === null) return null;
  if ("status" in error && typeof error.status === "number") return error.status;
  if (!("context" in error)) return null;
  const context = error.context;
  if (typeof context !== "object" || context === null || !("status" in context)) return null;
  return typeof context.status === "number" ? context.status : null;
};

type JsonResponseLike = {
  clone: () => JsonResponseLike;
  json: () => Promise<unknown>;
};

const isJsonResponseLike = (value: unknown): value is JsonResponseLike =>
  typeof value === "object" &&
  value !== null &&
  "clone" in value &&
  typeof value.clone === "function" &&
  "json" in value &&
  typeof value.json === "function";

const readFunctionErrorCode = async (error: unknown) => {
  if (typeof error !== "object" || error === null || !("context" in error)) return "";
  if (!isJsonResponseLike(error.context)) return "";

  try {
    const body = await error.context.clone().json();
    if (
      typeof body === "object" &&
      body !== null &&
      "code" in body &&
      typeof body.code === "string" &&
      /^[a-z0-9_-]{1,64}$/i.test(body.code)
    ) {
      return body.code;
    }
  } catch {
    return "";
  }

  return "";
};

export interface RegisterInput {
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  password: string;
}

export const signInWithUsername = async (username: string, password: string) => {
  const { data, error } = await supabase.functions.invoke<{
    access_token: string;
    refresh_token: string;
  }>("username-login", {
    body: { username: username.trim().toLowerCase(), password },
  });
  if (error) throw error;

  if (
    !data ||
    typeof data.access_token !== "string" ||
    typeof data.refresh_token !== "string"
  ) {
    throw new Error("Respons login tidak valid.");
  }

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  });
  if (sessionError) throw sessionError;
};

export const getUsernameLoginErrorMessage = (error: unknown) => {
  const status = readHttpStatus(error);
  const name = error instanceof Error ? error.name : "";

  if (name === "FunctionsFetchError") {
    return "Tidak dapat menghubungi layanan login. Periksa koneksi internet lalu coba lagi.";
  }
  if (status === 401) {
    return "Username atau kata sandi tidak sesuai.";
  }
  if (status === 402) {
    return "Proyek Supabase sedang dibatasi karena kuota atau tagihan. Periksa status dan penggunaan proyek Supabase, lalu coba lagi.";
  }
  if (status === 404) {
    return "Layanan login belum terpasang di Supabase. Aktifkan fungsi username-login lalu coba lagi.";
  }
  if (status === 503) {
    return "Layanan login belum dapat membaca akun. Periksa konfigurasi tabel users dan fungsi username-login di Supabase.";
  }

  return "Login belum berhasil. Periksa username dan kata sandi, lalu coba lagi.";
};

export const getRegistrationErrorMessage = (error: unknown) => {
  const { message, code } = readErrorDetails(error);
  const status = readHttpStatus(error);
  const name = error instanceof Error ? error.name : "";

  if (
    name === "FunctionsFetchError" ||
    message.includes("failed to fetch") ||
    message.includes("fetch failed") ||
    message.includes("network request failed") ||
    message.includes("network error")
  ) {
    return "Tidak dapat menghubungi layanan. Periksa koneksi internet lalu coba lagi.";
  }
  // ASVS 16.5.1: give a safe, actionable configuration error without exposing server details.
  if (status === 404) {
    return "Layanan pendaftaran belum terpasang di Supabase. Coba lagi setelah fungsi pendaftaran diaktifkan.";
  }
  if (
    status === 429 ||
    code === "over_email_send_rate_limit" ||
    message.includes("email rate limit") ||
    message.includes("too many requests")
  ) {
    return "Pendaftaran dibatasi sementara oleh layanan. Tunggu beberapa saat lalu coba lagi.";
  }
  if (code === "password_too_long") {
    return "Kata sandi terlalu panjang untuk format yang digunakan. Gunakan maksimal 72 byte.";
  }
  if (code === "weak_password" || message.includes("weak password")) {
    return "Kata sandi belum memenuhi ketentuan keamanan.";
  }
  if (code === "invalid_email" || message.includes("invalid email")) {
    return "Alamat email tidak valid. Periksa kembali penulisannya.";
  }
  if (code === "email_confirmation_required") {
    return "Pendaftaran tertahan karena Supabase masih meminta verifikasi email. Nonaktifkan konfirmasi email pada pengaturan Auth Supabase.";
  }
  if (code === "registration_conflict" || status === 409) {
    return "Data pendaftaran mungkin sudah digunakan. Periksa kembali email dan username, atau coba masuk jika pernah mendaftar.";
  }
  if (code === "profile_storage_failed") {
    return "Profil akun belum dapat disimpan. Periksa kolom dan izin tabel users di Supabase, lalu coba lagi.";
  }
  if (status === 422) {
    return "Supabase menolak data pendaftaran. Periksa alamat email dan ketentuan kata sandi.";
  }
  if (status === 503) {
    return "Layanan pendaftaran sedang tidak tersedia. Coba lagi nanti.";
  }

  // ASVS 16.5.1: hide unexpected backend details from the registration screen.
  return "Pendaftaran belum berhasil. Periksa kembali data atau coba lagi nanti.";
};

export const register = async (input: RegisterInput): Promise<void> => {
  const { data, error } = await supabase.functions.invoke<{
    access_token: string;
    refresh_token: string;
  }>("register-user", {
    body: input,
  });

  if (error) {
    const code = await readFunctionErrorCode(error);
    throw Object.assign(new Error(error.message), {
      code,
      status: readHttpStatus(error),
    });
  }

  if (
    !data ||
    typeof data.access_token !== "string" ||
    typeof data.refresh_token !== "string"
  ) {
    throw new Error("Respons pendaftaran tidak valid.");
  }

  // ASVS 6.3 and 14.3: account creation does not persist its returned tokens as a login session.
};

export const updateProfile = async (
  profileId: string,
  changes: Pick<UserProfile, "firstname" | "lastname" | "username">,
) => {
  const username = changes.username.trim().toLowerCase();
  if (!usernamePattern.test(username)) {
    throw new Error("Username harus 3–40 karakter, dimulai dan diakhiri huruf atau angka.");
  }

  const { data, error } = await supabase
    .from("users")
    .update({ ...changes, username })
    .eq("users_id", profileId)
    .select("users_id, firstname, lastname, username, email, isadmin")
    .single();

  if (error) throw error;
  return { ...data, id: data.users_id };
};

export const changePassword = async (newPassword: string) => {
  // ASVS 6.2: change credentials through the authenticated Supabase session.
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
};

export const changeEmail = async (email: string) => {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
    throw new Error("Alamat email tidak valid.");
  }

  // ASVS 6.2 and 8.3: let Supabase verify ownership before switching the account email.
  const { data, error } = await supabase.auth.updateUser({ email: normalizedEmail });
  if (error) throw error;
  return { email: data.user.email, pendingEmail: data.user.new_email ?? null };
};
