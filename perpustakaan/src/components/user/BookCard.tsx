import { BookCover } from "@/components/BookCover";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import type { BookWithRelations } from "@/features/user/book-service";
import { firstRelation } from "@/lib/relations";
import { Pressable, Text, View } from "react-native";

export const BookCard = ({ book, onPress }: { book: BookWithRelations; onPress: () => void }) => {
  const authorName = firstRelation(book.authors)?.author_name ?? "Penulis belum diisi";
  const categoryName = firstRelation(book.categories)?.category_name ?? "Tanpa kategori";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${book.book_name}, ${authorName}`}
      android_ripple={{ color: "rgba(37,99,235,0.14)" }}
      style={({ pressed }) => [
        {
          flex: 1,
          minWidth: 145,
          maxWidth: "50%",
          marginBottom: 12,
          padding: 6,
        },
        pressed && { opacity: 0.82 },
      ]}
    >
      <View
        style={[
          appStyles.card,
          { flex: 1, padding: 0, overflow: "hidden", borderRadius: 16, gap: 0 },
        ]}
      >
        <View style={{ position: "relative" }}>
          <BookCover
            image={book.book_img}
            style={{ width: "100%", height: 156, backgroundColor: palette.surfaceAlt }}
          />
          <View
            style={{
              position: "absolute",
              top: 9,
              right: 9,
              maxWidth: "84%",
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 6,
              backgroundColor: "rgba(11,44,87,0.9)",
            }}
          >
            <Text style={{ color: palette.white, fontSize: 11, fontWeight: "700" }} numberOfLines={1}>
              {categoryName}
            </Text>
          </View>
        </View>
        <View style={{ padding: 12, gap: 5 }}>
          <Text style={{ color: palette.text, fontWeight: "800" }} numberOfLines={2}>
            {book.book_name}
          </Text>
          <Text style={appStyles.muted} numberOfLines={1}>
            {authorName}
          </Text>
          <Text style={[appStyles.muted, { marginTop: 2 }]}>Stok: {book.book_stock}</Text>
        </View>
      </View>
    </Pressable>
  );
};
