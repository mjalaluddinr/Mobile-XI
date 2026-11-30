import { useAuth } from "@/features/auth/AuthProvider";
import { useFeedback } from "@/components/Feedback";
import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { router, Stack, useGlobalSearchParams, usePathname } from "expo-router";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const menuItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "grid-outline" },
  { href: "/admin/reference-data", label: "Penulis", icon: "person-outline", kind: "authors" },
  { href: "/admin/reference-data", label: "Penerbit", icon: "newspaper-outline", kind: "publishers" },
  { href: "/admin/reference-data", label: "Kategori", icon: "pricetag-outline", kind: "categories" },
  { href: "/admin/books", label: "Buku", icon: "book-outline" },
  { href: "/admin/reference-data", label: "Lemari", icon: "albums-outline", kind: "shelfs" },
  { href: "/admin/borrowings", label: "Peminjaman", icon: "receipt-outline" },
] as const;

const pageTitle = (pathname: string) => {
  if (pathname.startsWith("/admin/books/form")) return "Form buku";
  if (pathname.startsWith("/admin/books")) return "Kelola buku";
  if (pathname.startsWith("/admin/reference-data")) return "Data referensi";
  if (pathname.startsWith("/admin/borrowings")) return "Peminjaman";
  return "Ringkasan";
};

export const AdminDrawerLayout = () => {
  const pathname = usePathname();
  const params = useGlobalSearchParams<{ kind?: string }>();
  const { profile, signOut } = useAuth();
  const { confirm, showFeedback } = useFeedback();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const logout = async () => {
    setDrawerOpen(false);
    const confirmed = await confirm({
      variant: "warning",
      title: "Keluar dari akun?",
      message: "Anda perlu masuk kembali untuk membuka panel admin.",
      confirmLabel: "Keluar",
    });
    if (!confirmed) return;

    try {
      await signOut();
      showFeedback({
        variant: "success",
        title: "Berhasil keluar",
        message: "Sesi akun di perangkat ini sudah diakhiri.",
      });
    } catch {
      showFeedback({
        variant: "error",
        title: "Tidak dapat keluar",
        message: "Gagal mengakhiri sesi. Periksa koneksi lalu coba lagi.",
      });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <SafeAreaView edges={["top", "left", "right"]} style={{ backgroundColor: palette.surface }}>
        <View
          style={{
            minHeight: 64,
            paddingHorizontal: 16,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            borderBottomWidth: 1,
            borderBottomColor: palette.border,
          }}
        >
          <Pressable
            onPress={() => setDrawerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Buka menu admin"
            hitSlop={6}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 14,
              backgroundColor: pressed ? palette.surfaceAlt : "transparent",
            })}
          >
            <Ionicons name="menu" size={25} color={palette.text} />
          </Pressable>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: palette.text, fontSize: 16, fontWeight: "800" }}>
              {pageTitle(pathname)}
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>PustakaOne · Panel admin</Text>
          </View>
          <View
            accessible
            accessibilityLabel={`Admin ${profile?.firstname ?? ""}`}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: palette.primaryLight,
            }}
          >
            <Text style={{ color: palette.primary, fontSize: 14, fontWeight: "800" }}>
              {profile?.firstname?.trim().charAt(0).toUpperCase() || "A"}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="books/index" />
        <Stack.Screen name="books/form" options={{ presentation: "modal" }} />
        <Stack.Screen name="reference-data" />
        <Stack.Screen name="borrowings" />
      </Stack>

      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={{ flex: 1, flexDirection: "row", backgroundColor: "rgba(14, 31, 58, 0.48)" }}>
          <Pressable
            onPress={() => setDrawerOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Tutup menu"
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <SafeAreaView
            edges={["top", "bottom", "left"]}
            style={{
              width: "84%",
              maxWidth: 340,
              backgroundColor: palette.surface,
              borderTopRightRadius: 24,
              borderBottomRightRadius: 24,
              overflow: "hidden",
            }}
          >
            <View style={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14 }}>
              <LinearGradient
                colors={["#0B1E3D", "#123D79", "#1D5FC2"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  minHeight: 84,
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  borderRadius: 18,
                }}
              >
                <View
                  style={{
                    width: 54,
                    height: 54,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 19,
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.3)",
                    backgroundColor: "rgba(255,255,255,0.16)",
                  }}
                >
                  <MaterialCommunityIcons name="book-open-page-variant" size={29} color={palette.white} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ color: palette.white, fontSize: 20, fontWeight: "800", letterSpacing: -0.5 }}>
                    PustakaOne
                  </Text>
                  <Text style={{ color: "#C8E4FF", fontSize: 12, fontWeight: "600" }}>
                    Perpustakaan dalam genggaman
                  </Text>
                </View>
                <Pressable
                  onPress={() => setDrawerOpen(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup menu admin"
                  hitSlop={6}
                  style={{ width: 36, height: 44, alignItems: "center", justifyContent: "center" }}
                >
                  <Ionicons name="close" size={22} color={palette.white} />
                </Pressable>
              </LinearGradient>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 8, gap: 6 }}>
              {menuItems.map((item) => {
                const active = pathname === item.href &&
                  (!("kind" in item) || params.kind === item.kind);
                return (
                  <Pressable
                    key={"kind" in item ? `${item.href}:${item.kind}` : item.href}
                    onPress={() => {
                      setDrawerOpen(false);
                      router.replace("kind" in item
                        ? { pathname: item.href, params: { kind: item.kind } }
                        : item.href);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => ({
                      minHeight: 50,
                      paddingHorizontal: 13,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 13,
                      borderRadius: 14,
                      backgroundColor: active ? palette.primaryLight : palette.surface,
                      opacity: pressed ? 0.74 : 1,
                    })}
                  >
                    <Ionicons
                      name={item.icon}
                      size={21}
                      color={active ? palette.primary : palette.textMuted}
                    />
                    <Text
                      style={{
                        color: active ? palette.primary : palette.text,
                        fontSize: 14,
                        fontWeight: active ? "800" : "600",
                      }}
                    >
                      {item.label}
                    </Text>
                    {active ? <View style={{ flex: 1 }} /> : null}
                    {active ? <Ionicons name="chevron-forward" size={17} color={palette.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={{ padding: 14, gap: 7, borderTopWidth: 1, borderTopColor: palette.border }}>
              <Pressable
                onPress={() => void logout()}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  minHeight: 48,
                  paddingHorizontal: 13,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 13,
                  borderRadius: 14,
                  backgroundColor: pressed ? "#FEE4E2" : "transparent",
                })}
              >
                <Ionicons name="log-out-outline" size={20} color={palette.danger} />
                <Text style={{ color: palette.danger, fontSize: 14, fontWeight: "700" }}>
                  Keluar
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
};
