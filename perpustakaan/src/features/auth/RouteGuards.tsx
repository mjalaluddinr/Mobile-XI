import { useAuth } from "@/features/auth/AuthProvider";
import { palette } from "@/constants/theme";
import { ErrorState, LoadingState } from "@/components/Feedback";
import { AdminDrawerLayout } from "@/components/admin/AdminDrawerLayout";
import { Redirect, Stack } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

export const AuthRoutes = () => {
  const { session, profile, loading, profileError, refreshSession } = useAuth();

  if (loading) return <LoadingState />;
  if (profileError) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <ErrorState message={profileError} onRetry={() => void refreshSession()} />
      </View>
    );
  }
  if (session && profile) {
    return <Redirect href={profile.isadmin ? "/admin/dashboard" : "/user/home"} />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
};

const GuardFeedback = ({
  children,
  requireAdmin,
}: {
  children: ReactNode;
  requireAdmin?: boolean;
}) => {
  const { session, profile, loading, profileError, refreshProfile } = useAuth();

  if (loading) return <LoadingState />;
  if (!session) return <Redirect href="/auth/login" />;
  if (profileError) return <ErrorState message={profileError} onRetry={() => void refreshProfile()} />;
  if (!profile) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background, justifyContent: "center", padding: 24 }}>
        <Text style={{ color: palette.text, textAlign: "center" }}>
          Profil akun belum tersedia. Hubungi pengelola perpustakaan.
        </Text>
      </View>
    );
  }
  if (requireAdmin && !profile.isadmin) return <Redirect href="/user/home" />;

  return children;
};

export const UserRouteGuard = () => (
  <GuardFeedback>
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="books/[id]" options={{ headerShown: true, title: "Detail Buku" }} />
      <Stack.Screen name="books/borrow" options={{ headerShown: true, title: "Ajukan Peminjaman" }} />
    </Stack>
  </GuardFeedback>
);

export const AdminRouteGuard = () => (
  <GuardFeedback requireAdmin>
    <AdminDrawerLayout />
  </GuardFeedback>
);
