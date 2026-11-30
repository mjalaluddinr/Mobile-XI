import { BookCover } from "@/components/BookCover";
import { EmptyState, ErrorState, LoadingState, Notice, useFeedback } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { approveBorrowing, listAllBorrowings, returnBorrowing, returnBorrowingDetail } from "@/features/admin/admin-service";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getErrorMessage, getSupabaseErrorCode } from "@/lib/error-message";
import { firstRelation } from "@/lib/relations";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Text, View } from "react-native";

type BorrowingList = Awaited<ReturnType<typeof listAllBorrowings>>;
const formatDate = (value: string | null) => value
  ? new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
  : "Belum tersedia";
const getBorrowingError = (cause: unknown, fallback: string) => {
  const code = getSupabaseErrorCode(cause);
  if (code === "42702") {
    return "Fungsi pengembalian satu buku di Supabase masih memakai versi lama. Jalankan 20261130170000_fix_partial_book_return.sql di SQL Editor.";
  }
  if (["PGRST202", "PGRST204", "42703"].includes(code)) {
    return "Skema persetujuan dan tanggal belum diterapkan. Jalankan 20261130130000_borrowing_approval_and_dates.sql di Supabase SQL Editor.";
  }
  return getErrorMessage(cause, fallback);
};

const AdminBorrowingsPage = () => {
  const [borrowings, setBorrowings] = useState<BorrowingList>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const searchTerm = useDebouncedValue(search.trim());
  const { showFeedback, confirm } = useFeedback();

  const load = useCallback(async () => {
    try { setBorrowings(await listAllBorrowings()); }
    catch (cause) { setError(`Daftar peminjaman tidak dapat dimuat: ${getBorrowingError(cause, "Periksa izin Supabase.")}`); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const filteredBorrowings = useMemo(() => {
    const term = searchTerm.toLocaleLowerCase();
    if (!term) return borrowings;
    return borrowings.filter((borrowing) => {
      const user = Array.isArray(borrowing.users) ? borrowing.users[0] : borrowing.users;
      const details = borrowing.borrowing_details ?? [];
      return [user?.firstname, user?.lastname, user?.email, borrowing.borrowing_notes, borrowing.borrowing_status,
        ...details.map((detail) => firstRelation(detail.books)?.book_name)]
        .filter(Boolean).join(" ").toLocaleLowerCase().includes(term);
    });
  }, [borrowings, searchTerm]);

  const approve = async (borrowingId: string) => {
    const accepted = await confirm({
      title: "Konfirmasi peminjaman?",
      message: "Apakah Anda yakin mengonfirmasi peminjaman ini? Setelah dikonfirmasi, status menjadi dipinjam dan tanggal mulai pinjam dicatat hari ini.",
      confirmLabel: "Konfirmasi",
    });
    if (!accepted) return;
    setProcessingId(borrowingId);
    try {
      await approveBorrowing(borrowingId);
      const now = new Date().toISOString();
      setBorrowings((items) => items.map((item) => item.borrowing_id === borrowingId
        ? {
            ...item,
            borrowing_status: "borrowed",
            borrowing_approved_at: now,
            borrowing_details: (item.borrowing_details ?? []).map((detail) => ({
              ...detail,
              detail_borrowed_at: detail.detail_borrowed_at ?? now,
            })),
          }
        : item));
      showFeedback({ variant: "success", title: "Peminjaman dikonfirmasi", message: "Tanggal mulai pinjam sudah dicatat." });
    } catch (cause) {
      showFeedback({ variant: "error", title: "Konfirmasi belum berhasil", message: getBorrowingError(cause, "Periksa izin admin dan coba lagi." ) });
    } finally { setProcessingId(""); }
  };

  const markOneReturned = async (borrowingId: string, detailId: string) => {
    setProcessingId(detailId);
    try {
      await returnBorrowingDetail(detailId);
      const returnedAt = new Date().toISOString();
      setBorrowings((items) => items.map((item) => {
        if (item.borrowing_id !== borrowingId) return item;
        const details = (item.borrowing_details ?? []).map((detail) => detail.detail_id === detailId
          ? { ...detail, detail_isreturned: true, detail_returned_at: returnedAt }
          : detail);
        const allReturned = details.every((detail) => detail.detail_isreturned);
        return {
          ...item,
          borrowing_details: details,
          borrowing_isreturned: allReturned,
          borrowing_status: allReturned ? "returned" : "borrowed",
        };
      }));
      showFeedback({ variant: "success", title: "Buku dikembalikan", message: "Tanggal kembali dicatat dan stok buku diperbarui." });
    } catch (cause) {
      showFeedback({ variant: "error", title: "Pengembalian belum dicatat", message: getBorrowingError(cause, "Periksa izin admin dan coba lagi.") });
    } finally { setProcessingId(""); }
  };

  const markAllReturned = async (borrowingId: string) => {
    const accepted = await confirm({ title: "Kembalikan semua buku?", message: "Semua buku yang masih dipinjam pada transaksi ini akan dicatat kembali hari ini.", confirmLabel: "Kembalikan semua" });
    if (!accepted) return;
    setProcessingId(borrowingId);
    try {
      await returnBorrowing(borrowingId);
      const returnedAt = new Date().toISOString();
      setBorrowings((items) => items.map((item) => item.borrowing_id === borrowingId
        ? {
            ...item,
            borrowing_isreturned: true,
            borrowing_status: "returned",
            borrowing_details: (item.borrowing_details ?? []).map((detail) => ({
              ...detail,
              detail_isreturned: true,
              detail_returned_at: detail.detail_returned_at ?? returnedAt,
            })),
          }
        : item));
      showFeedback({ variant: "success", title: "Semua buku dikembalikan", message: "Tanggal kembali dicatat untuk semua buku." });
    } catch (cause) {
      showFeedback({ variant: "error", title: "Pengembalian belum dicatat", message: getBorrowingError(cause, "Periksa izin admin dan coba lagi.") });
    } finally { setProcessingId(""); }
  };

  return <Page scroll={false} topSafeArea={false}>
    <FlatList
      style={{ flex: 1 }}
      data={filteredBorrowings}
      keyExtractor={(item) => item.borrowing_id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
      ListHeaderComponent={<View style={{ gap: 6, marginBottom: 8 }}>
        <Text style={appStyles.title}>Peminjaman</Text>
        <Text style={appStyles.subtitle}>Konfirmasi pengajuan, lalu catat pengembalian buku.</Text>
        <TextField placeholder="Cari anggota, judul buku, atau status..." accessibilityLabel="Cari peminjaman berdasarkan nama, buku, atau status" value={search} onChangeText={setSearch} autoCapitalize="none" returnKeyType="search" maxLength={100} />
        {error && borrowings.length > 0 ? <Notice error message={error} /> : null}
      </View>}
      ListEmptyComponent={loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => { setLoading(true); setError(""); void load(); }} /> : <EmptyState message={search.trim() ? "Tidak ada peminjaman yang cocok dengan pencarian." : "Belum ada peminjaman."} />}
      refreshing={loading}
      onRefresh={() => { setLoading(true); setError(""); void load(); }}
      renderItem={({ item: borrowing }) => {
        const user = Array.isArray(borrowing.users) ? borrowing.users[0] : borrowing.users;
        const details = borrowing.borrowing_details ?? [];
        const pendingDetails = details.filter((detail) => !detail.detail_isreturned);
        const returnedCount = details.filter((detail) => detail.detail_isreturned).reduce((sum, detail) => sum + detail.detail_quantity, 0);
        const totalCount = details.reduce((sum, detail) => sum + detail.detail_quantity, 0);
        const label = borrowing.borrowing_status === "pending"
          ? "Menunggu"
          : borrowing.borrowing_status === "returned" || pendingDetails.length === 0
            ? "Dikembalikan"
            : returnedCount > 0 ? "Sebagian kembali" : "Dipinjam";
        const labelColor = label === "Menunggu" ? palette.warningText : label === "Dikembalikan" ? palette.successText : palette.primary;
        const labelBg = label === "Menunggu" ? palette.warningBackground : label === "Dikembalikan" ? palette.successBackground : palette.primaryLight;
        const waiting = borrowing.borrowing_status === "pending";
        const loaned = borrowing.borrowing_status === "borrowed";

        return <View style={[appStyles.card, { gap: 14 }]}>
          <View style={appStyles.sectionRow}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={appStyles.heading}>{user ? `${user.firstname} ${user.lastname}` : "Anggota"}</Text>
              <Text style={appStyles.muted}>{user?.email ?? "Alamat email tidak tersedia"}</Text>
            </View>
            <View style={[appStyles.pill, { backgroundColor: labelBg }]}>
              <Text style={[appStyles.pillText, { color: labelColor }]}>{label}</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <Text style={[appStyles.muted, { flex: 1 }]}>Diajukan {formatDate(borrowing.borrowing_created_at)}</Text>
            {borrowing.borrowing_approved_at ? <Text style={[appStyles.muted, { flex: 1, textAlign: "right" }]}>Mulai pinjam {formatDate(borrowing.borrowing_approved_at)}</Text> : null}
          </View>
          <View style={{ gap: 9 }}>
            {details.map((detail) => {
              const book = firstRelation(detail.books);
              return <View key={detail.detail_id} style={{ flexDirection: "row", gap: 12, padding: 10, borderRadius: 14, backgroundColor: palette.primaryLight }}>
                <BookCover image={book?.book_img ?? ""} style={{ width: 58, height: 78, borderRadius: 8 }} />
                <View style={{ flex: 1, minWidth: 0, justifyContent: "center", gap: 5 }}>
                  <Text style={{ color: palette.navy, fontWeight: "800" }} numberOfLines={2}>{book?.book_name ?? "Buku"}</Text>
                  <Text style={appStyles.muted}>{detail.detail_quantity} buku</Text>
                  {detail.detail_isreturned
                    ? <Text style={[appStyles.muted, { color: "#000000" }]}>Tanggal kembali: {formatDate(detail.detail_returned_at)}</Text>
                    : waiting ? <Text style={appStyles.muted}>Menunggu konfirmasi</Text> : null}
                  {loaned && !detail.detail_isreturned ? <PrimaryButton title="Konfirmasi kembali" loading={processingId === detail.detail_id} disabled={Boolean(processingId)} onPress={() => void markOneReturned(borrowing.borrowing_id, detail.detail_id)} style={{ minHeight: 38, alignSelf: "flex-end", paddingHorizontal: 12, borderRadius: 12 }} /> : null}
                </View>
              </View>;
            })}
          </View>
          {!waiting ? <Text style={appStyles.muted}>{returnedCount} dari {totalCount} buku sudah kembali</Text> : null}
          {borrowing.borrowing_notes ? <Text style={{ color: palette.text, lineHeight: 20 }}>Catatan: {borrowing.borrowing_notes}</Text> : null}
          {waiting ? <PrimaryButton title="Konfirmasi peminjaman" loading={processingId === borrowing.borrowing_id} disabled={Boolean(processingId)} onPress={() => void approve(borrowing.borrowing_id)} style={{ minHeight: 42, alignSelf: "flex-end", paddingHorizontal: 14, borderRadius: 12 }} /> : null}
          {loaned && pendingDetails.length > 1 ? <PrimaryButton title="Konfirmasi semua kembali" variant="secondary" loading={processingId === borrowing.borrowing_id} disabled={Boolean(processingId)} onPress={() => void markAllReturned(borrowing.borrowing_id)} style={{ minHeight: 42, alignSelf: "flex-end", paddingHorizontal: 14, borderRadius: 12 }} /> : null}
        </View>;
      }}
    />
  </Page>;
};

export default AdminBorrowingsPage;
