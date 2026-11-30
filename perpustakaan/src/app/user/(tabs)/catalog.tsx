import { BookCard } from "@/components/user/BookCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { listBooks } from "@/features/user/book-service";
import type { BookWithRelations } from "@/features/user/book-service";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getSupabaseErrorCode } from "@/lib/error-message";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Text } from "react-native";

const CatalogPage = () => {
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError("");
    void listBooks(debouncedSearch)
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
  }, [debouncedSearch]));

  return (
    <Page scroll={false}>
      <Text style={appStyles.title}>Katalog Buku</Text>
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
            void listBooks(debouncedSearch).then(setBooks).catch((cause) => {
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
