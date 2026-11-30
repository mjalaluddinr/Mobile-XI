import { BookCard } from "@/components/user/BookCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  listBookCategories,
  listFeaturedBooks,
} from "@/features/user/book-service";
import type { BookCategory, BookWithRelations } from "@/features/user/book-service";
import { getSupabaseErrorCode } from "@/lib/error-message";
import AntDesign from "@expo/vector-icons/AntDesign";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

const categoryColors = [
  [palette.navy, palette.primary],
  [palette.deepBlue, palette.accent],
  [palette.primary, palette.deepBlue],
  [palette.navy, palette.accent],
] as const;
const borrowingSteps = [
  { title: "Pilih buku", description: "Temukan buku dari katalog." },
  { title: "Ajukan pinjaman", description: "Tentukan jumlah dan kirim pengajuan." },
  { title: "Tunggu konfirmasi", description: "Admin mencatat tanggal mulai pinjam." },
  { title: "Kembalikan buku", description: "Buku dapat dikembalikan bertahap." },
];

const HomePage = () => {
  const { profile } = useAuth();
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [categories, setCategories] = useState<BookCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [carouselWidth, setCarouselWidth] = useState(0);
  const categoryListRef = useRef<FlatList<BookCategory> | null>(null);
  const activeSlideIndex = useRef(0);
  const isCarouselDragging = useRef(false);
  const lastCarouselTouchAt = useRef(0);
  const [visibleSlideIndex, setVisibleSlideIndex] = useState(0);

  const load = useCallback(async (isActive: () => boolean = () => true) => {
    try {
      const [featured, categoryList] = await Promise.all([
        listFeaturedBooks(6),
        listBookCategories(),
      ]);
      if (isActive()) {
        setBooks(featured);
        setCategories(categoryList);
      }
    } catch (cause) {
      if (isActive()) setError(getSupabaseErrorCode(cause) === "42501"
        ? "Akses baca katalog belum diizinkan. Jalankan admin-schema-access-fix.sql di Supabase SQL Editor."
        : "Beranda belum dapat dimuat. Periksa koneksi dan skema Supabase.");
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

  useFocusEffect(useCallback(() => {
    if (categories.length < 2) return;
    const timer = setInterval(() => {
      if (isCarouselDragging.current || Date.now() - lastCarouselTouchAt.current < 1500) return;
      const nextIndex = (activeSlideIndex.current + 1) % categories.length;
      activeSlideIndex.current = nextIndex;
      setVisibleSlideIndex(nextIndex);
      categoryListRef.current?.scrollToOffset({ offset: nextIndex * 218, animated: true });
    }, 2500);

    return () => clearInterval(timer);
  }, [categories.length]));

  const openCatalog = () => router.push("/user/catalog");

  return (
    <Page>
      <View style={{ gap: 4 }}>
        <Text style={{ color: palette.textMuted, fontSize: 14, fontWeight: "600" }}>
          Senang melihatmu lagi,
        </Text>
        <Text style={appStyles.title}>{profile?.firstname ?? "Pembaca"} 👋</Text>
      </View>

      <LinearGradient
        colors={[palette.navy, palette.deepBlue, palette.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ minHeight: 190, borderRadius: 24, padding: 20, justifyContent: "space-between", overflow: "hidden" }}
      >
        <View pointerEvents="none" style={{ position: "absolute", width: 180, height: 180, borderRadius: 90, borderWidth: 24, borderColor: "rgba(255,255,255,0.06)", right: -56, top: -62 }} />
        <View style={{ maxWidth: 260, gap: 8 }}>
          <Text style={{ color: "#D7E9FF", fontSize: 13, fontWeight: "700" }}>Ruang bacamu hari ini</Text>
          <Text style={{ color: palette.white, fontSize: 25, lineHeight: 31, fontWeight: "800", letterSpacing: -0.5 }}>
            Satu buku bisa membuka dunia baru.
          </Text>
          <Text style={{ color: "#D7E9FF", fontSize: 13, lineHeight: 19 }}>
            Temukan bacaan yang pas untukmu.
          </Text>
        </View>
        <Pressable
          onPress={openCatalog}
          accessibilityRole="button"
          accessibilityLabel="Cari buku di katalog"
          android_ripple={{ color: "rgba(255,255,255,0.18)" }}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 9, marginTop: 16, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 14, backgroundColor: palette.white, opacity: pressed ? 0.82 : 1 })}
        >
          <AntDesign name="search" size={16} color={palette.navy} />
          <Text style={{ color: palette.navy, fontSize: 14, fontWeight: "800" }}>Jelajahi katalog</Text>
        </Pressable>
      </LinearGradient>

      <View style={{ gap: 12 }}>
        <View style={{ gap: 3 }}>
          <Text style={appStyles.heading}>Alur peminjaman</Text>
          <Text style={appStyles.muted}>Empat langkah sederhana sampai buku kembali.</Text>
        </View>
        <View style={[appStyles.card, { gap: 0, paddingVertical: 6 }]}>
          {borrowingSteps.map((step, index) => (
            <View key={step.title} style={{ flexDirection: "row", gap: 13, minHeight: 64 }}>
              <View style={{ width: 34, alignItems: "center" }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: index === 0 ? palette.primary : palette.primaryLight }}>
                  <Text style={{ color: index === 0 ? palette.white : palette.navy, fontSize: 12, fontWeight: "800" }}>{index + 1}</Text>
                </View>
                {index < borrowingSteps.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 26, backgroundColor: palette.border }} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 13, gap: 2 }}>
                <Text style={{ color: palette.text, fontSize: 14, fontWeight: "800" }}>{step.title}</Text>
                <Text style={appStyles.muted}>{step.description}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <View style={appStyles.sectionRow}>
          <View style={{ gap: 2 }}>
            <Text style={appStyles.heading}>Jelajahi kategori</Text>
            <Text style={appStyles.muted}>Geser atau pilih kategori bacaanmu</Text>
          </View>
          <Text style={{ color: palette.primary, fontSize: 12, fontWeight: "700" }}>{categories.length} kategori</Text>
        </View>
        {loading ? <LoadingState label="Memuat kategori..." /> : null}
        {!loading && categories.length > 0 ? (
          <>
            <FlatList
              ref={categoryListRef}
              onLayout={(event) => setCarouselWidth(event.nativeEvent.layout.width)}
              horizontal
              data={categories}
              keyExtractor={(item) => item.category_id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingRight: Math.max(0, carouselWidth - 206) }}
              snapToInterval={218}
              snapToAlignment="start"
              decelerationRate="fast"
              onScrollBeginDrag={() => {
                isCarouselDragging.current = true;
                lastCarouselTouchAt.current = Date.now();
              }}
              onScrollEndDrag={(event) => {
                isCarouselDragging.current = false;
                lastCarouselTouchAt.current = Date.now();
                const index = Math.min(categories.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / 218)));
                activeSlideIndex.current = index;
                setVisibleSlideIndex(index);
              }}
              onMomentumScrollEnd={(event) => {
                isCarouselDragging.current = false;
                lastCarouselTouchAt.current = Date.now();
                const index = Math.min(categories.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / 218)));
                activeSlideIndex.current = index;
                setVisibleSlideIndex(index);
              }}
              renderItem={({ item, index }) => (
                <Pressable
                  onPress={() => router.push({ pathname: "/user/catalog", params: { categoryId: item.category_id, categoryName: item.category_name } })}
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat kategori ${item.category_name}`}
                  style={({ pressed }) => ({ width: 206, height: 142, borderRadius: 20, overflow: "hidden", opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}
                >
                  <LinearGradient
                    colors={categoryColors[index % categoryColors.length]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ flex: 1, padding: 16, justifyContent: "space-between", overflow: "hidden" }}
                  >
                  <View style={{ gap: 6 }}>
                    <Text style={{ color: palette.white, fontSize: 18, fontWeight: "800" }} numberOfLines={2}>{item.category_name}</Text>
                    <Text style={{ color: "#D7E9FF", fontSize: 12, fontWeight: "600" }}>Ketuk untuk melihat buku</Text>
                    </View>
                  </LinearGradient>
                </Pressable>
              )}
            />
            {categories.length > 1 ? (
              <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 }}>
                {categories.map((category, index) => (
                  <Pressable
                    key={category.category_id}
                    accessibilityRole="button"
                    accessibilityLabel={`Tampilkan kategori ${category.category_name}`}
                    onPress={() => {
                      isCarouselDragging.current = false;
                      lastCarouselTouchAt.current = Date.now();
                      activeSlideIndex.current = index;
                      setVisibleSlideIndex(index);
                      categoryListRef.current?.scrollToOffset({ offset: index * 218, animated: true });
                    }}
                    style={{ width: index === visibleSlideIndex ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: index === visibleSlideIndex ? palette.primary : palette.border }}
                  />
                ))}
              </View>
            ) : null}
          </>
        ) : null}
        {!loading && !error && categories.length === 0 ? <Text style={appStyles.muted}>Kategori akan tampil di sini setelah ditambahkan admin.</Text> : null}
      </View>

      <View style={{ gap: 10 }}>
        <View style={appStyles.sectionRow}>
          <View style={{ gap: 2 }}>
            <Text style={appStyles.heading}>Koleksi buku</Text>
            <Text style={appStyles.muted}>Pilihan terbaru untuk mulai dibaca.</Text>
          </View>
          <Pressable onPress={openCatalog} accessibilityRole="link" hitSlop={8}>
            <Text style={{ color: palette.primary, fontWeight: "800" }}>Lihat semua</Text>
          </Pressable>
        </View>

        {loading ? <LoadingState label="Memuat koleksi..." /> : null}
        {!loading && error ? <ErrorState message={error} onRetry={() => { setLoading(true); setError(""); void load(); }} /> : null}
        {!loading && !error && books.length === 0 ? <EmptyState message="Belum ada buku di katalog. Silakan kembali lagi nanti." /> : null}
        {!loading && !error && books.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 }}>
            {books.map((book) => (
              <BookCard
                key={book.book_id}
                book={book}
                onPress={() => router.push({ pathname: "/user/books/[id]", params: { id: book.book_id } })}
              />
            ))}
          </View>
        ) : null}
      </View>
    </Page>
  );
};

export default HomePage;
