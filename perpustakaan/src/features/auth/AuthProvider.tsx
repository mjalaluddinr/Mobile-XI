import { supabase } from "@/lib/supabase";
import type { UserProfile } from "@/features/auth/types";
import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

interface AuthContextValue {
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  profileError: string | null;
  refreshProfile: () => Promise<void>;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const getProfileErrorMessage = (error: unknown) => {
  // ASVS 16.5.1: map known database failures to safe guidance without exposing raw server errors.
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : "";
  if (code === "42703") {
    return "Kolom profil yang dibutuhkan tidak ditemukan di tabel users Supabase.";
  }
  if (code === "PGRST116") {
    return "Profil akun belum ditemukan di tabel users Supabase.";
  }
  if (code === "42501") {
    return "Aplikasi tidak memiliki izin membaca profil akun. Periksa kebijakan akses tabel users di Supabase.";
  }

  return "Data akun belum dapat dimuat. Periksa koneksi dan akses tabel users.";
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const requestId = useRef(0);
  const activeUserId = useRef<string | null>(null);
  const authEventReceived = useRef(false);

  const loadProfile = useCallback(async (userId: string, request: number, authEmail?: string | null) => {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("users_id, firstname, lastname, username, email, isadmin")
        // ASVS 8.2.2: bind role/profile reads to the authenticated UUID, not a mutable email.
        .eq("users_id", userId)
        .maybeSingle();

      if (error) throw error;
      if (request !== requestId.current) return;

      if (!data) {
        setProfile(null);
        setProfileError(
          "Profil akun tidak ditemukan. Pastikan users_id sama dengan ID akun Auth dan akses tabel diizinkan.",
        );
        return;
      }

      setProfile({
        id: data.users_id,
        firstname: data.firstname,
        lastname: data.lastname,
        username: data.username,
        email: authEmail || data.email,
        isadmin: data.isadmin,
      });
      setProfileError(null);
    } catch (error) {
      if (request !== requestId.current) return;
      setProfile(null);
      setProfileError(getProfileErrorMessage(error));
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, []);

  const applySession = useCallback(
    (nextSession: Session | null) => {
      const request = ++requestId.current;
      activeUserId.current = nextSession?.user.id ?? null;
      setSession(nextSession);

      if (!nextSession) {
        setProfile(null);
        setProfileError(null);
        setLoading(false);
        return;
      }

      setProfile(null);
      setProfileError(null);
      setLoading(true);
      setTimeout(() => {
        void loadProfile(nextSession.user.id, request, nextSession.user.email);
      }, 0);
    },
    [loadProfile],
  );

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      authEventReceived.current = true;
      if (nextSession && activeUserId.current === nextSession.user.id) {
        setSession(nextSession);
        if (event === "USER_UPDATED") {
          // Reload the database-backed profile after Auth confirms an email change.
          const request = ++requestId.current;
          setTimeout(() => {
            void loadProfile(nextSession.user.id, request, nextSession.user.email);
          }, 0);
        }
        return;
      }
      applySession(nextSession);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setLoading(false);
        setProfileError("Sesi tidak dapat diperiksa. Coba buka ulang aplikasi.");
        return;
      }
      if (!authEventReceived.current) applySession(data.session);
    });

    return () => {
      active = false;
      requestId.current += 1;
      subscription.unsubscribe();
    };
  }, [applySession, loadProfile]);

  const refreshProfile = useCallback(async () => {
    if (!session) return;
    const request = ++requestId.current;
    setLoading(true);
    await loadProfile(session.user.id, request, session.user.email);
  }, [loadProfile, session]);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    setProfileError(null);
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      setLoading(false);
      setProfileError("Sesi tidak dapat diperiksa. Coba buka ulang aplikasi.");
      return;
    }
    applySession(data.session);
  }, [applySession]);

  const signOut = useCallback(async () => {
    // ASVS 14.3.1: local sign-out removes the persisted client session.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, profile, loading, profileError, refreshProfile, refreshSession, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth harus digunakan di dalam AuthProvider");
  return value;
};
