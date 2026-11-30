import { useAuth } from "@/features/auth/AuthProvider";
import { BookCard } from "@/components/user/BookCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { getSupabaseErrorCode } from "@/lib/error-message";
import { listBooks } from "@/features/user/book-service";
import type { BookWithRelations } from "@/features/user/book-service";
import AntDesign from "@expo/vector-icons/AntDesign";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

const HomePage = () => {
  const { profile } = useAuth();
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (isActive: () => boolean = () => true) => {
    try {
      const items = (await listBooks()).slice(0, 6);
      if (isActive()) setBooks(items);
    } catch (cause) {
      if (isActive()) setError(getSupabaseErrorCode(cause) === "42501"
        ? "Akses baca katalog belum diizinkan. Jalankan admin-schema-access-fix.sql di Supabase SQL Editor."
        : "Koleksi belum dapat dimuat. Periksa koneksi dan skema Supabase.");
    } finally {
      if (isActive()) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError("");
    void load(() => active);
    return () => { active = false; };
  }, [load]));

  return (
    <Page>
      <View style={{ gap: 6 }}>
        <Text style={{ color: palette.primary, fontSize: 13, fontWeight: "800", letterSpacing: 0.8 }}>
          PERPUSTAKAAN DIGITAL
        </Text>
        <Text style={appStyles.title}>Halo, {profile?.firstname ?? "Pembaca"}!</Text>
        <Text style={appStyles.subtitle}>Ada cerita baru yang menunggu untuk ditemukan.</Text>
      </View>

      <Pressable
        onPress={() => router.push("/user/catalog")}
        accessibilityRole="button"
        accessibilityLabel="Cari dan jelajahi buku"
        style={({ pressed }) => [
          appStyles.card,
          {
            backgroundColor: palette.primary,
            borderColor: palette.primary,
            minHeight: 140,
            justifyContent: "center",
            padding: 20,
          },
          pressed && appStyles.buttonPressed,
        ]}
      >
        <View style={[appStyles.sectionRow, { alignItems: "center" }]}>
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={{ color: palette.white, fontSize: 19, fontWeight: "800" }}>
              Temukan bacaanmu
            </Text>
            <Text style={{ color: "#E3EDFF", fontSize: 14, lineHeight: 20 }}>
              Jelajahi koleksi dan pinjam buku favoritmu.
            </Text>
          </View>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              backgroundColor: "rgba(255,255,255,0.16)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <AntDesign name="search" size={22} color={palette.white} />
          </View>
        </View>
      </Pressable>

      <View style={appStyles.sectionRow}>
        <Text style={appStyles.heading}>Koleksi terbaru</Text>
        <Pressable
          onPress={() => router.push("/user/catalog")}
          accessibilityRole="link"
          hitSlop={8}
        >
          <Text style={{ color: palette.primary, fontWeight: "700" }}>Lihat semua</Text>
        </Pressable>
      </View>

      {loading ? <LoadingState /> : null}
      {!loading && error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            setError("");
            void load();
          }}
        />
      ) : null}
      {!loading && !error && books.length === 0 ? (
        <EmptyState message="Belum ada buku di katalog. Silakan kembali lagi nanti." />
      ) : null}
      {!loading && !error ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 }}>
          {books.map((book) => (
            <BookCard
              key={book.book_id}
              book={book}
              onPress={() =>
                router.push({ pathname: "/user/books/[id]", params: { id: book.book_id } })
              }
            />
          ))}
        </View>
      ) : null}
    </Page>
  );
};

export default HomePage;
