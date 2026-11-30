import { BookCover } from "@/components/BookCover";
import { ErrorState, LoadingState, Notice } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { getBook } from "@/features/user/book-service";
import type { BookWithRelations } from "@/features/user/book-service";
import { firstRelation } from "@/lib/relations";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

const BookDetailsPage = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [book, setBook] = useState<BookWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) {
      setError("Buku tidak ditemukan.");
      setLoading(false);
      return;
    }
    try {
      setBook(await getBook(id));
    } catch {
      setError("Detail buku tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (loading) return <LoadingState />;
  if (error || !book) {
    return (
      <ErrorState
        message={error || "Buku tidak ditemukan."}
        onRetry={() => {
          setLoading(true);
          setError("");
          void load();
        }}
      />
    );
  }

  return (
    <Page topSafeArea={false}>
      <BookCover
        image={book.book_img}
        style={{ width: 176, height: 230, borderRadius: 16, alignSelf: "center" }}
      />
      <View style={appStyles.card}>
        <Text style={appStyles.heading}>{book.book_name}</Text>
        <Text style={appStyles.subtitle}>
          {firstRelation(book.authors)?.author_name ?? "Penulis belum diisi"} ·{" "}
          {firstRelation(book.categories)?.category_name ?? "Tanpa kategori"}
        </Text>
        <View style={appStyles.separator} />
        <Text style={appStyles.muted}>ISBN</Text>
        <Text style={{ color: palette.text }}>{book.book_isbn.trim()}</Text>
        <Text style={appStyles.muted}>Penerbit</Text>
        <Text style={{ color: palette.text }}>
          {firstRelation(book.publishers)?.publisher_name ?? "Belum diisi"}
        </Text>
        <Text style={appStyles.muted}>Rak</Text>
        <Text style={{ color: palette.text }}>
          {firstRelation(book.shelfs)
            ? `${firstRelation(book.shelfs)?.shelf_name} · ${firstRelation(book.shelfs)?.shelf_position}`
            : "Belum diatur"}
        </Text>
        <Text style={appStyles.muted}>Deskripsi</Text>
        <Text style={{ color: palette.text, lineHeight: 22 }}>{book.book_description}</Text>
      </View>
      {book.book_stock < 1 ? <Notice message="Stok buku sedang habis." /> : null}
      <PrimaryButton
        title="Ajukan peminjaman"
        disabled={book.book_stock < 1}
        onPress={() =>
          router.push({ pathname: "/user/books/borrow", params: { id: book.book_id } })
        }
      />
    </Page>
  );
};

export default BookDetailsPage;
