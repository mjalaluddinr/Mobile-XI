import { withSupabase } from "npm:@supabase/server@1";
import { createClient } from "npm:@supabase/supabase-js@2";
import bcrypt from "npm:bcryptjs@3.0.3";

type JsonRecord = Record<string, unknown>;

const usernamePattern = /^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$/;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const jsonResponse = (code: string, status: number) =>
  Response.json(
    { code },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );

const errorCode = (error: unknown) => {
  if (typeof error !== "object" || error === null || !("code" in error)) return "unknown";
  const code = error.code;
  return typeof code === "string" && /^[a-z0-9_-]{1,64}$/i.test(code) ? code : "unknown";
};

const readDefaultSecretKey = () => {
  const rawKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (rawKeys) {
    try {
      const keys: unknown = JSON.parse(rawKeys);
      if (isRecord(keys) && typeof keys.default === "string") return keys.default;
    } catch {
      console.error("register-user has invalid SUPABASE_SECRET_KEYS configuration");
    }
  }

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? null;
};

export default {
  // ASVS 8.2.1: registration is intentionally public; the gateway still verifies its JWT.
  fetch: withSupabase({ auth: "none" }, async (request, context) => {
    if (request.method !== "POST") return jsonResponse("method_not_allowed", 405);

    const contentType = request.headers.get("content-type")?.split(";")[0].trim();
    if (contentType !== "application/json") return jsonResponse("invalid_request", 400);

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 2048) {
      return jsonResponse("invalid_request", 400);
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse("invalid_request", 400);
    }
    if (!isRecord(payload)) return jsonResponse("invalid_request", 400);

    const firstname = typeof payload.firstname === "string" ? payload.firstname.trim() : "";
    const lastname = typeof payload.lastname === "string" ? payload.lastname.trim() : "";
    const username =
      typeof payload.username === "string" ? payload.username.trim().toLowerCase() : "";
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const password = typeof payload.password === "string" ? payload.password : "";

    // ASVS 2.2.2: enforce registration rules at the trusted service boundary.
    if (
      !firstname ||
      firstname.length > 60 ||
      /[\u0000-\u001f\u007f]/.test(firstname) ||
      !lastname ||
      lastname.length > 60 ||
      /[\u0000-\u001f\u007f]/.test(lastname) ||
      !usernamePattern.test(username) ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < 8 ||
      password.length > 128
    ) {
      return jsonResponse("invalid_request", 400);
    }

    if (new TextEncoder().encode(password).byteLength > 72) {
      return jsonResponse("password_too_long", 400);
    }

    const projectUrl = Deno.env.get("SUPABASE_URL");
    const secretKey = readDefaultSecretKey();
    if (!projectUrl || !secretKey) {
      console.error("register-user is missing its server-side Supabase configuration");
      return jsonResponse("registration_unavailable", 503);
    }

    const adminClient = createClient(projectUrl, secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });

    const usernameLookupPattern = username.replace(/[_%]/g, "\\$&");
    const { data: matchingUsernames, error: usernameLookupError } = await adminClient
      .from("users")
      .select("users_id")
      .ilike("username", usernameLookupPattern)
      .limit(1);
    if (usernameLookupError) {
      console.error("register-user username lookup failed", errorCode(usernameLookupError));
      return jsonResponse("registration_unavailable", 503);
    }
    // ASVS 6.3.8: keep username and email conflicts on the same response path.
    if (matchingUsernames.length > 0) return jsonResponse("registration_conflict", 409);

    const { data: signedUp, error: signUpError } = await context.supabase.auth.signUp({
      email,
      password,
      options: {
        data: { firstname, lastname, username },
      },
    });

    let userId: string;
    let session: typeof signedUp.session;
    let createdAuthUser = false;

    if (signUpError) {
      if (
        signUpError.code === "user_already_exists" ||
        signUpError.code === "email_exists"
      ) {
        const { data: signedIn, error: signInError } =
          await context.supabase.auth.signInWithPassword({ email, password });
        if (signInError || !signedIn.user || !signedIn.session) {
          if (signInError?.status === 429) return jsonResponse("rate_limited", 429);
          return jsonResponse("registration_conflict", 409);
        }
        userId = signedIn.user.id;
        session = signedIn.session;
      } else {
        if (signUpError.status === 429) return jsonResponse("rate_limited", 429);
        if (signUpError.code === "weak_password") {
          return jsonResponse("weak_password", 422);
        }
        if (signUpError.code === "email_address_invalid") {
          return jsonResponse("invalid_email", 422);
        }
        console.error("register-user Auth signup failed", errorCode(signUpError));
        return jsonResponse("registration_unavailable", 503);
      }
    } else {
      if (!signedUp.user) {
        console.error("register-user Auth signup returned no user");
        return jsonResponse("registration_unavailable", 503);
      }
      userId = signedUp.user.id;
      session = signedUp.session;
      createdAuthUser = true;

      if (!session) {
        const { error: cleanupError } = await adminClient.auth.admin.deleteUser(userId);
        if (cleanupError) {
          console.error("register-user could not clean up an unconfirmed Auth user", errorCode(cleanupError));
        }
        return jsonResponse("email_confirmation_required", 409);
      }
    }

    const cleanupNewAuthUser = async () => {
      if (!createdAuthUser) return;
      const { error: cleanupError } = await adminClient.auth.admin.deleteUser(userId);
      if (cleanupError) {
        console.error("register-user Auth cleanup failed", errorCode(cleanupError));
      }
    };

    const { data: existingProfile, error: profileLookupError } = await adminClient
      .from("users")
      .select("users_id")
      .eq("users_id", userId)
      .maybeSingle();
    if (profileLookupError) {
      console.error("register-user profile lookup failed", errorCode(profileLookupError));
      await cleanupNewAuthUser();
      return jsonResponse("profile_storage_failed", 503);
    }
    if (existingProfile) {
      return jsonResponse("registration_conflict", 409);
    }

    const { data: usernameOwner, error: finalUsernameLookupError } = await adminClient
      .from("users")
      .select("users_id")
      .ilike("username", usernameLookupPattern)
      .limit(1)
      .maybeSingle();
    if (finalUsernameLookupError) {
      console.error("register-user final username lookup failed", errorCode(finalUsernameLookupError));
      await cleanupNewAuthUser();
      return jsonResponse("registration_unavailable", 503);
    }
    if (usernameOwner) {
      await cleanupNewAuthUser();
      return jsonResponse("registration_conflict", 409);
    }

    let passwordHash: string;
    try {
      // ASVS 11.4.2: store only a salted, computationally expensive password hash.
      passwordHash = await bcrypt.hash(password, 12);
    } catch {
      console.error("register-user password hashing failed");
      await cleanupNewAuthUser();
      return jsonResponse("registration_unavailable", 503);
    }

    const { error: profileInsertError } = await adminClient.from("users").insert({
      users_id: userId,
      firstname,
      lastname,
      username,
      email,
      password: passwordHash,
      isadmin: false,
    });
    if (profileInsertError) {
      console.error("register-user profile insert failed", errorCode(profileInsertError));
      await cleanupNewAuthUser();
      if (profileInsertError.code === "23505") {
        return jsonResponse("registration_conflict", 409);
      }
      return jsonResponse("profile_storage_failed", 503);
    }

    return jsonResponseWithSession(session.access_token, session.refresh_token);
  }),
};

const jsonResponseWithSession = (accessToken: string, refreshToken: string) =>
  Response.json(
    { access_token: accessToken, refresh_token: refreshToken },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
