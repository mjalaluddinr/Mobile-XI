import { deleteBook } from "@/features/admin/admin-service";
import { BookCover } from "@/components/BookCover";
import { EmptyState, ErrorState, LoadingState, Notice, useFeedback } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { listBooks } from "@/features/user/book-service";
import type { BookWithRelations } from "@/features/user/book-service";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getErrorMessage } from "@/lib/error-message";
import { firstRelation } from "@/lib/relations";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

const AdminBooksPage = () => {
  const [books, setBooks] = useState<BookWithRelations[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const { showFeedback, confirm } = useFeedback();

  useFocusEffect(
    useCallback(() => {
    let active = true;
    setLoading(true);
    void listBooks(debouncedSearch)
      .then((data) => {
        if (active) setBooks(data);
      })
      .catch((cause) => {
        if (active) setError(`Daftar buku tidak dapat dimuat: ${getErrorMessage(cause, "Periksa izin Supabase.")}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    }, [debouncedSearch]),
  );

  const remove = async (id: string) => {
    const book = books.find((item) => item.book_id === id);
    if (!book) return;
    const confirmed = await confirm({
      variant: "error",
      title: "Hapus buku?",
      message: `Buku "${book.book_name}" akan dihapus. Buku yang memiliki riwayat peminjaman mungkin tidak dapat dihapus.`,
      confirmLabel: "Ya, Hapus",
      destructive: true,
    });
    if (!confirmed) return;

    setDeletingId(id);
    try {
      await deleteBook(id);
      setBooks((current) => current.filter((book) => book.book_id !== id));
      showFeedback({
        variant: "success",
        title: "Buku dihapus",
        message: `"${book.book_name}" berhasil dihapus dari katalog.`,
      });
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Buku tidak dapat dihapus",
        message: getErrorMessage(
          cause,
          "Periksa apakah buku masih digunakan dalam riwayat peminjaman.",
        ),
      });
    } finally {
      setDeletingId("");
    }
  };

  return (
    <Page scroll={false} topSafeArea={false}>
      <FlatList
        style={{ flex: 1 }}
        data={books}
        showsVerticalScrollIndicator={false}
        keyExtractor={(item) => item.book_id}
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 8 }}>
            <Text style={appStyles.title}>Kelola Buku</Text>
            <Text style={appStyles.subtitle}>Tambah, ubah, dan hapus koleksi perpustakaan.</Text>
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
            <PrimaryButton title="Tambah buku" onPress={() => router.push("/admin/books/form")} />
            {error && books.length > 0 ? <Notice error message={error} /> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => {
                setLoading(true);
                setError("");
                void listBooks(debouncedSearch).then(setBooks).catch((cause) => {
                  setError(`Daftar buku tidak dapat dimuat: ${getErrorMessage(cause, "Periksa izin Supabase.")}`);
                }).finally(() => setLoading(false));
              }}
            />
          ) : (
            <EmptyState
              message={
                search.trim()
                  ? "Tidak ada buku yang cocok dengan pencarian."
                  : "Belum ada data buku."
              }
            />
          )
        }
        refreshing={loading}
        onRefresh={() => {
          setLoading(true);
          setError("");
          void listBooks(debouncedSearch).then(setBooks).catch((cause) => {
            setError(`Daftar buku tidak dapat dimuat: ${getErrorMessage(cause, "Periksa izin Supabase.")}`);
          }).finally(() => setLoading(false));
        }}
        renderItem={({ item: book }) => (
          <View style={appStyles.card}>
            <View style={appStyles.row}>
              <BookCover
                image={book.book_img}
                style={{ width: 64, height: 88, borderRadius: 8 }}
              />
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={appStyles.heading} numberOfLines={2}>{book.book_name}</Text>
                <Text style={appStyles.muted} numberOfLines={1}>
                  {firstRelation(book.authors)?.author_name ?? "Penulis belum diisi"}
                </Text>
                <Text style={appStyles.muted}>
                  Stok {book.book_stock} · {firstRelation(book.categories)?.category_name ?? "Tanpa kategori"}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 9 }}>
              <Pressable
                onPress={() =>
                  router.push({ pathname: "/admin/books/form", params: { id: book.book_id } })
                }
                accessibilityRole="button"
                accessibilityLabel={`Ubah buku ${book.book_name}`}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: palette.border,
                  backgroundColor: pressed ? palette.surfaceAlt : palette.surface,
                })}
              >
                <Ionicons name="create-outline" size={17} color={palette.primary} />
                <Text style={{ color: palette.primary, fontSize: 13, fontWeight: "700" }}>Ubah</Text>
              </Pressable>
              <Pressable
                disabled={Boolean(deletingId)}
                onPress={() => void remove(book.book_id)}
                accessibilityRole="button"
                accessibilityLabel={`Hapus buku ${book.book_name}`}
                accessibilityState={{ disabled: Boolean(deletingId) }}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#F2C7C4",
                  backgroundColor: pressed ? "#FEE4E2" : palette.surface,
                  opacity: deletingId && deletingId !== book.book_id ? 0.55 : 1,
                })}
              >
                <Ionicons name="trash-outline" size={17} color={palette.danger} />
                <Text style={{ color: palette.danger, fontSize: 13, fontWeight: "700" }}>
                  {deletingId === book.book_id ? "Menghapus" : "Hapus"}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </Page>
  );
};

export default AdminBooksPage;
