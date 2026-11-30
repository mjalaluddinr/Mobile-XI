import { ErrorState, LoadingState, useFeedback } from "@/components/Feedback";
import { BookCover } from "@/components/BookCover";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { useAuth } from "@/features/auth/AuthProvider";
import { listBooks, getBook } from "@/features/user/book-service";
import type { BookWithRelations } from "@/features/user/book-service";
import { createBorrowing } from "@/features/user/borrowing-service";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getErrorMessage } from "@/lib/error-message";
import { firstRelation } from "@/lib/relations";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";

type SelectedBook = { book: BookWithRelations; quantity: number };
const MAX_COPIES = 10;

const BorrowPage = () => {
  const { profile } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [selected, setSelected] = useState<SelectedBook[]>([]);
  const [notes, setNotes] = useState("");
  const [loadingBook, setLoadingBook] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [bookSearch, setBookSearch] = useState("");
  const [availableBooks, setAvailableBooks] = useState<BookWithRelations[]>([]);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const searchTerm = useDebouncedValue(bookSearch.trim());
  const { showFeedback } = useFeedback();
  const totalCopies = useMemo(() => selected.reduce((sum, item) => sum + item.quantity, 0), [selected]);

  const load = useCallback(async () => {
    if (!id) {
      setError("Buku tidak ditemukan.");
      setLoadingBook(false);
      return;
    }
    try {
      const book = await getBook(id);
      setSelected([{ book, quantity: 1 }]);
    } catch {
      setError("Detail buku tidak dapat dimuat.");
    } finally {
      setLoadingBook(false);
    }
  }, [id]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  useEffect(() => {
    if (!pickerOpen) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setLoadingBooks(true);
      return listBooks(searchTerm);
    }).then((items) => {
      if (active) setAvailableBooks(items.filter((item) => item.book_stock > 0));
    }).catch(() => {
      if (active) setAvailableBooks([]);
    }).finally(() => {
      if (active) setLoadingBooks(false);
    });
    return () => { active = false; };
  }, [pickerOpen, searchTerm]);

  const changeQuantity = (bookId: string, delta: number) => {
    setSelected((items) => items.flatMap((item) => {
      if (item.book.book_id !== bookId) return [item];
      const quantity = item.quantity + delta;
      if (quantity < 1) return [];
      if (quantity > item.book.book_stock || totalCopies + delta > MAX_COPIES) return [item];
      return [{ ...item, quantity }];
    }));
  };

  const addBook = (book: BookWithRelations) => {
    const current = selected.find((item) => item.book.book_id === book.book_id);
    if (totalCopies >= MAX_COPIES) return;
    if (current) {
      changeQuantity(book.book_id, 1);
    } else {
      setSelected((items) => [...items, { book, quantity: 1 }]);
    }
    setPickerOpen(false);
    setBookSearch("");
  };

  const submit = async () => {
    if (selected.length === 0 || totalCopies < 1) return;
    if (selected.some(({ book, quantity }) => quantity > book.book_stock)) {
      showFeedback({ variant: "error", title: "Stok berubah", message: "Jumlah yang dipilih melebihi stok terbaru. Perbarui pilihan buku." });
      return;
    }
    setSubmitting(true);
    try {
      await createBorrowing(selected.map(({ book, quantity }) => ({ bookId: book.book_id, quantity })), notes);
      setSuccess(true);
      showFeedback({
        variant: "success",
        title: "Pengajuan berhasil dikirim",
        message: "Pantau status setiap buku di halaman riwayat.",
        actionLabel: "Lihat riwayat",
        onAction: () => router.replace("/user/history"),
      });
    } catch (cause) {
      showFeedback({ variant: "error", title: "Pengajuan belum berhasil", message: getErrorMessage(cause, "Periksa koneksi dan stok buku, lalu coba kembali.") });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingBook) return <LoadingState />;
  if (error && selected.length === 0) return <ErrorState message={error} onRetry={() => { setLoadingBook(true); setError(""); void load(); }} />;

  return (
    <Page topSafeArea={false}>
      <View style={{ gap: 8 }}>
        <Text style={appStyles.title}>Konfirmasi peminjaman</Text>
        <Text style={appStyles.subtitle}>Pilih satu atau beberapa buku. Maksimal {MAX_COPIES} eksemplar dalam satu pengajuan.</Text>
      </View>
      <View style={[appStyles.card, { backgroundColor: palette.surfaceAlt }]}>
        {selected.map(({ book, quantity }) => (
          <View key={book.book_id} style={{ flexDirection: "row", gap: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: palette.border }}>
            <BookCover image={book.book_img} style={{ width: 68, height: 92, borderRadius: 10 }} />
            <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
            <Text style={appStyles.heading}>{book.book_name}</Text>
            <Text style={appStyles.muted}>{firstRelation(book.authors)?.author_name ?? "Penulis belum diisi"} · Stok {book.book_stock}</Text>
            <View style={[appStyles.sectionRow, { justifyContent: "flex-start" }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Kurangi ${book.book_name}`} onPress={() => changeQuantity(book.book_id, -1)} style={{ padding: 8, backgroundColor: palette.blueLight, borderRadius: 10 }}><Text style={{ color: palette.navy, fontWeight: "800" }}>−</Text></Pressable>
              <Text style={{ color: palette.text, fontWeight: "700" }}>{quantity} buku</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Tambah ${book.book_name}`} onPress={() => changeQuantity(book.book_id, 1)} disabled={totalCopies >= MAX_COPIES || quantity >= book.book_stock} style={{ padding: 8, backgroundColor: palette.blueLight, borderRadius: 10, opacity: totalCopies >= MAX_COPIES || quantity >= book.book_stock ? 0.45 : 1 }}><Text style={{ color: palette.navy, fontWeight: "800" }}>+</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => setSelected((items) => items.filter((item) => item.book.book_id !== book.book_id))} style={{ marginLeft: "auto", padding: 8 }}><Text style={{ color: palette.danger, fontWeight: "700" }}>Hapus</Text></Pressable>
            </View>
            </View>
          </View>
        ))}
        <Text style={appStyles.muted}>Peminjam: {profile?.firstname} {profile?.lastname}</Text>
        <Text style={{ color: palette.primary, fontWeight: "800" }}>Total {totalCopies} eksemplar</Text>
      </View>
      <PrimaryButton title="Tambah buku" variant="secondary" onPress={() => setPickerOpen(true)} disabled={totalCopies >= MAX_COPIES} />
      <TextField label="Catatan untuk petugas" hint="(Opsional)" value={notes} onChangeText={setNotes} multiline maxLength={500} style={appStyles.inputArea} placeholder="Tulis catatan untuk petugas" />
      {success ? <PrimaryButton title="Lihat riwayat" onPress={() => router.replace("/user/history")} /> : <PrimaryButton title="Kirim pengajuan" loading={submitting} disabled={selected.length === 0} onPress={() => void submit()} />}

      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <Page scroll={false} topSafeArea>
          <Text style={appStyles.title}>Pilih buku</Text>
          <TextField placeholder="Cari judul, penulis, atau kategori..." value={bookSearch} onChangeText={setBookSearch} autoCapitalize="none" returnKeyType="search" />
          {loadingBooks ? <LoadingState /> : null}
          <FlatList
            style={{ flex: 1 }}
            data={availableBooks}
            keyExtractor={(book) => book.book_id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
            ListEmptyComponent={!loadingBooks ? <Text style={appStyles.muted}>Tidak ada buku tersedia untuk dipilih.</Text> : undefined}
            renderItem={({ item }) => {
              const current = selected.find((entry) => entry.book.book_id === item.book_id);
              return <Pressable onPress={() => addBook(item)} disabled={totalCopies >= MAX_COPIES} style={[appStyles.card, { flexDirection: "row", alignItems: "center", backgroundColor: palette.surfaceAlt }]}>
                <BookCover image={item.book_img} style={{ width: 58, height: 78, borderRadius: 8 }} />
                <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
                  <Text style={appStyles.heading} numberOfLines={2}>{item.book_name}</Text>
                  <Text style={appStyles.muted} numberOfLines={1}>{firstRelation(item.authors)?.author_name ?? "Penulis belum diisi"} · Stok {item.book_stock}{current ? ` · Dipilih ${current.quantity}` : ""}</Text>
                  <Text style={{ color: palette.primary, fontWeight: "800" }}>{current ? "Tambah satu eksemplar" : "Tambahkan ke pengajuan"}</Text>
                </View>
              </Pressable>;
            }}
          />
          <PrimaryButton title="Selesai memilih" variant="secondary" onPress={() => setPickerOpen(false)} />
        </Page>
      </Modal>
    </Page>
  );
};

export default BorrowPage;
