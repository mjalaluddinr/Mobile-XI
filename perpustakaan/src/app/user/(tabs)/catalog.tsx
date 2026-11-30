import { BookCard } from "@/components/user/BookCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { listBooks } from "@/features/user/book-service";
import type { BookWithRelations } from "@/features/user/book-service";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getSupabaseErrorCode } from "@/lib/error-message";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

const CatalogPage = () => {
  const { categoryId: routeCategoryId, categoryName: routeCategoryName } = useLocalSearchParams<{
    categoryId?: string;
    categoryName?: string;
  }>();
  const categoryId = typeof routeCategoryId === "string" && routeCategoryId.length > 0
    ? routeCategoryId
    : undefined;
  const categoryName = typeof routeCategoryName === "string" && routeCategoryName.length > 0
    ? routeCategoryName
    : undefined;
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError("");
    void listBooks(debouncedSearch, categoryId)
      .then((data) => {
        if (active) setBooks(data);
      })
      .catch((cause) => {
        if (active) setError(getSupabaseErrorCode(cause) === "42501"
          ? "Akses baca katalog belum diizinkan. Jalankan admin-schema-access-fix.sql di Supabase SQL Editor."
          : "Katalog belum dapat dimuat. Periksa koneksi dan skema Supabase.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [categoryId, debouncedSearch]));

  return (
    <Page scroll={false}>
      <Text style={appStyles.title}>Katalog Buku</Text>
      {categoryName ? (
        <View style={[appStyles.pill, { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 8, backgroundColor: palette.primaryLight }]}>
          <Text style={[appStyles.pillText, { color: palette.navy }]}>Kategori: {categoryName}</Text>
          <Pressable
            onPress={() => router.setParams({ categoryId: undefined, categoryName: undefined })}
            accessibilityRole="button"
            accessibilityLabel="Hapus pilihan kategori"
            hitSlop={8}
          >
            <Text style={{ color: palette.navy, fontWeight: "800", fontSize: 16, lineHeight: 18 }}>×</Text>
          </Pressable>
        </View>
      ) : null}
      <TextField
        placeholder="Cari buku, penulis, atau kategori..."
        accessibilityLabel="Cari buku, penulis, atau kategori"
        value={search}
        onChangeText={(value) => {
          setSearch(value);
          setError("");
        }}
        autoCapitalize="none"
        returnKeyType="search"
        maxLength={100}
      />
      {loading ? <LoadingState /> : null}
      {!loading && error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            setError("");
            void listBooks(debouncedSearch, categoryId).then(setBooks).catch((cause) => {
              setError(getSupabaseErrorCode(cause) === "42501"
                ? "Akses baca katalog belum diizinkan. Jalankan admin-schema-access-fix.sql di Supabase SQL Editor."
                : "Katalog belum dapat dimuat. Periksa koneksi dan skema Supabase.");
            }).finally(() => setLoading(false));
          }}
        />
      ) : null}
      {!loading && !error && books.length === 0 ? (
        <EmptyState message={search.trim() ? "Tidak ada buku yang cocok dengan pencarian." : "Katalog masih kosong."} />
      ) : null}
      {!loading && !error ? (
        <FlatList
          style={{ flex: 1 }}
          data={books}
          keyExtractor={(item) => item.book_id}
          numColumns={2}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          columnWrapperStyle={{ justifyContent: "space-between" }}
          renderItem={({ item }) => (
            <BookCard
              book={item}
              onPress={() =>
                router.push({ pathname: "/user/books/[id]", params: { id: item.book_id } })
              }
            />
          )}
        />
      ) : null}
    </Page>
  );
};

export default CatalogPage;
