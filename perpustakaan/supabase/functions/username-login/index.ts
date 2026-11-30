import { withSupabase } from "npm:@supabase/server@1";
import { createClient } from "npm:@supabase/supabase-js@2";
import bcrypt from "npm:bcryptjs@3.0.3";

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const jsonResponse = (body: JsonRecord, status: number) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

const invalidCredentials = () =>
  jsonResponse({ error: "Username atau kata sandi tidak sesuai." }, 401);

const unavailable = () =>
  jsonResponse({ error: "Layanan login sementara tidak tersedia." }, 503);

const readDefaultSecretKey = () => {
  const rawKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (rawKeys) {
    try {
      const keys: unknown = JSON.parse(rawKeys);
      if (isRecord(keys) && typeof keys.default === "string") return keys.default;
    } catch {
      return null;
    }
  }

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? null;
};

export default {
  // The caller is not signed in yet; the handler authenticates credentials itself.
  // Keep the gateway JWT check enabled for the app's legacy anon JWT, but don't
  // require the newer sb_publishable key in the @supabase/server wrapper.
  fetch: withSupabase({ auth: "none" }, async (request, context) => {
    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed." }, 405);
    }

    const contentType = request.headers.get("content-type")?.split(";")[0].trim();
    if (contentType !== "application/json") {
      return jsonResponse({ error: "Invalid request." }, 400);
    }

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 2048) {
      return jsonResponse({ error: "Invalid request." }, 400);
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: "Invalid request." }, 400);
    }

    if (!isRecord(payload)) return jsonResponse({ error: "Invalid request." }, 400);

    const username = typeof payload.username === "string" ? payload.username.trim().toLowerCase() : "";
    const password = typeof payload.password === "string" ? payload.password : "";
    if (
      !/^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$/.test(username) ||
      password.length === 0 ||
      password.length > 128
    ) {
      return invalidCredentials();
    }

    const projectUrl = Deno.env.get("SUPABASE_URL");
    const secretKey = readDefaultSecretKey();
    if (!projectUrl || !secretKey) {
      console.error("username-login is missing its server-side Supabase configuration");
      return unavailable();
    }

    const adminClient = createClient(projectUrl, secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });

    // ASVS 8.3.1: username-to-email resolution stays in the trusted service layer.
    const { data: profiles, error: lookupError } = await adminClient
      .from("users")
      .select("users_id, email, password")
      .eq("username", username)
      .limit(2);

    if (lookupError) {
      console.error("username-login profile lookup failed", lookupError.code ?? "unknown");
      return unavailable();
    }

    const profile = profiles.length === 1 ? profiles[0] : null;
    const profileEmail = typeof profile?.email === "string" ? profile.email.trim().toLowerCase() : null;
    const profileId = typeof profile?.users_id === "string" ? profile.users_id : null;
    if (!profile || !profileEmail || !profileId) {
      console.info("username-login rejected", { stage: "profile_not_found_or_ambiguous" });
      return invalidCredentials();
    }

    // ASVS 6.3.1: verify legacy credentials only on the server and never return the stored hash.
    const storedHash = typeof profile.password === "string" ? profile.password : "";
    let legacyPasswordMatches = false;
    if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(storedHash)) {
      try {
        legacyPasswordMatches = await bcrypt.compare(password, storedHash);
      } catch {
        console.error("username-login legacy password verification failed");
        return unavailable();
      }
      if (!legacyPasswordMatches) {
        console.info("username-login rejected", { stage: "legacy_password_mismatch" });
      }
    }

    if (legacyPasswordMatches) {
      // ASVS 6.4.1: migrate the verified password into Supabase Auth for a normal Auth session.
      const { data: authUser, error: authUserError } = await adminClient.auth.admin.getUserById(profileId);
      if (
        authUserError ||
        !authUser.user ||
        authUser.user.email?.trim().toLowerCase() !== profileEmail
      ) {
        console.info("username-login rejected", { stage: "auth_profile_mismatch" });
        return invalidCredentials();
      }

      const { error: passwordUpdateError } = await adminClient.auth.admin.updateUserById(profileId, {
        password,
        // ASVS 2.1.5: confirm the email only after the submitted password proves the legacy account.
        email_confirm: true,
      });
      if (passwordUpdateError) {
        console.error("username-login Auth password migration failed", passwordUpdateError.code ?? "unknown");
        return unavailable();
      }
    }

    // ASVS 6.3.8: always complete authentication through Supabase Auth before issuing a session.
    const { data, error } = await context.supabase.auth.signInWithPassword({
      email: profileEmail,
      password,
    });
    if (error || !data.session || data.user.id !== profileId) {
      console.info("username-login rejected", {
        stage: legacyPasswordMatches ? "auth_after_legacy_migration" : "auth_password_rejected",
        auth_code: error?.code ?? "none",
      });
      return invalidCredentials();
    }

    return jsonResponse(
      {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      },
      200,
    );
  }),
};
