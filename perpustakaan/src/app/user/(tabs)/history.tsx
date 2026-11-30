import { BookCover } from "@/components/BookCover";
import { EmptyState, ErrorState, LoadingState } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { useAuth } from "@/features/auth/AuthProvider";
import { listMyBorrowings } from "@/features/user/borrowing-service";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { firstRelation } from "@/lib/relations";
import { getSupabaseErrorCode } from "@/lib/error-message";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Text, View } from "react-native";

type BorrowingList = Awaited<ReturnType<typeof listMyBorrowings>>;
type BorrowingDetail = NonNullable<BorrowingList[number]["borrowing_details"]>[number];
const formatDate = (value: string | null) => value
  ? new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
  : "Belum tersedia";
const summarizeByDate = (details: BorrowingDetail[], getDate: (detail: BorrowingDetail) => string | null) => {
  const counts = new Map<string, number>();
  for (const detail of details) {
    const date = formatDate(getDate(detail));
    counts.set(date, (counts.get(date) ?? 0) + detail.detail_quantity);
  }
  return Array.from(counts, ([date, count]) => ({ date, count }));
};
const bookCountLabel = (count: number) => `${count} buku`;

const HistoryPage = () => {
  const { profile } = useAuth();
  const [borrowings, setBorrowings] = useState<BorrowingList>([]);
  const [search, setSearch] = useState("");
  const searchTerm = useDebouncedValue(search.trim());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!profile) { setLoading(false); return; }
    try { setBorrowings(await listMyBorrowings(profile.id)); }
    catch (cause) {
      setError(getSupabaseErrorCode(cause) === "42501"
        ? "Akses baca riwayat belum diizinkan oleh Supabase. Jalankan admin-schema-access-fix.sql di SQL Editor."
        : "Riwayat peminjaman tidak dapat dimuat. Periksa koneksi dan skema Supabase.");
    } finally { setLoading(false); }
  }, [profile]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const filteredBorrowings = useMemo(() => {
    const term = searchTerm.toLocaleLowerCase();
    if (!term) return borrowings;
    return borrowings.filter((borrowing) => {
      const details = borrowing.borrowing_details ?? [];
      return [borrowing.borrowing_notes, borrowing.borrowing_status,
        borrowing.borrowing_created_at, borrowing.borrowing_approved_at,
        formatDate(borrowing.borrowing_created_at), formatDate(borrowing.borrowing_approved_at),
        ...details.map((detail) => firstRelation(detail.books)?.book_name)]
        .filter(Boolean).join(" ").toLocaleLowerCase().includes(term);
    });
  }, [borrowings, searchTerm]);

  return <Page scroll={false}>
    <FlatList
      style={{ flex: 1 }}
      data={filteredBorrowings}
      keyExtractor={(item) => item.borrowing_id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
      ListHeaderComponent={<View style={{ gap: 6, marginBottom: 8 }}>
        <Text style={appStyles.title}>Riwayat Peminjaman</Text>
        <Text style={appStyles.subtitle}>Tanggal peminjaman dan status setiap buku.</Text>
        <TextField placeholder="Cari buku, catatan, atau status..." accessibilityLabel="Cari riwayat berdasarkan buku, catatan, atau status" value={search} onChangeText={setSearch} autoCapitalize="none" returnKeyType="search" maxLength={100} />
        {error && borrowings.length > 0 ? <Text style={{ color: palette.danger }}>{error}</Text> : null}
      </View>}
      ListEmptyComponent={loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => { setLoading(true); setError(""); void load(); }} /> : <EmptyState message={search.trim() ? "Tidak ada riwayat yang cocok dengan pencarian." : "Belum ada riwayat peminjaman."} />}
      refreshing={loading}
      onRefresh={() => { setLoading(true); setError(""); void load(); }}
      renderItem={({ item: borrowing }) => {
        const details = borrowing.borrowing_details ?? [];
        const bookGroups = new Map<string, { book: { book_id: string; book_name: string; book_img: string } | null; details: BorrowingDetail[] }>();
        for (const detail of details) {
          const book = firstRelation(detail.books);
          const key = book?.book_id ?? book?.book_name ?? detail.detail_id;
          const group = bookGroups.get(key);
          if (group) group.details.push(detail);
          else bookGroups.set(key, { book, details: [detail] });
        }
        return <View style={appStyles.card}>
          <View style={appStyles.sectionRow}>
            <Text style={[appStyles.heading, { flex: 1 }]}>Pengajuan buku</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={appStyles.muted}>Diajukan</Text>
              <Text style={[appStyles.muted, { color: palette.text }]}>{formatDate(borrowing.borrowing_created_at)}</Text>
            </View>
            {borrowing.borrowing_approved_at ? <View style={{ flex: 1, alignItems: "flex-end", gap: 2 }}>
              <Text style={appStyles.muted}>Mulai dipinjam</Text>
              <Text style={[appStyles.muted, { color: palette.text, textAlign: "right" }]}>{formatDate(borrowing.borrowing_approved_at)}</Text>
            </View> : null}
          </View>
          <View style={{ gap: 10 }}>
            {Array.from(bookGroups, ([key, group]) => {
              const copies = group.details;
              const totalCopies = copies.reduce((sum, detail) => sum + detail.detail_quantity, 0);
              const returnedCopies = copies.filter((detail) => detail.detail_isreturned);
              const borrowedCopies = copies.filter((detail) => !detail.detail_isreturned);
              const groupStatus = borrowing.borrowing_status === "pending"
                ? "Menunggu"
                : borrowedCopies.length === 0
                  ? "Dikembalikan"
                  : returnedCopies.length > 0
                    ? "Sebagian kembali"
                    : "Dipinjam";
              const groupStatusColor = groupStatus === "Menunggu"
                ? palette.warningText
                : groupStatus === "Dikembalikan"
                  ? palette.successText
                  : palette.primary;
              const groupStatusBg = groupStatus === "Menunggu"
                ? palette.warningBackground
                : groupStatus === "Dikembalikan"
                  ? palette.successBackground
                  : palette.surface;
              const borrowedDates = summarizeByDate(borrowedCopies, (detail) => detail.detail_borrowed_at ?? borrowing.borrowing_approved_at);
              const returnedDates = summarizeByDate(returnedCopies, (detail) => detail.detail_returned_at);
              return <View key={key} style={{ flexDirection: "row", gap: 12, padding: 10, borderRadius: 14, backgroundColor: palette.primaryLight }}>
                <BookCover image={group.book?.book_img ?? ""} style={{ width: 58, height: 78, borderRadius: 8 }} />
                <View style={{ flex: 1, minWidth: 0, justifyContent: "center", gap: 5 }}>
                  <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 6 }}>
                    <Text style={{ color: palette.navy, fontWeight: "800", flex: 1 }} numberOfLines={2}>{group.book?.book_name ?? "Buku"}</Text>
                    <View style={[appStyles.pill, { backgroundColor: groupStatusBg, paddingHorizontal: 8, paddingVertical: 4 }]}>
                      <Text style={[appStyles.pillText, { color: groupStatusColor, fontSize: 10 }]}>{groupStatus}</Text>
                    </View>
                  </View>
                  <Text style={appStyles.muted}>{bookCountLabel(totalCopies)}</Text>
                  {borrowing.borrowing_status === "pending" ? <Text style={appStyles.muted}>Menunggu konfirmasi admin</Text> : null}
                  {borrowing.borrowing_status !== "pending" ? borrowedDates.map(({ date, count }) => <Text key={`borrowed-${date}`} style={appStyles.muted}>{bookCountLabel(count)} dipinjam sejak {date}</Text>) : null}
                  {returnedDates.map(({ date, count }) => <Text key={`returned-${date}`} style={[appStyles.muted, { color: "#000000" }]}>{bookCountLabel(count)} dikembalikan: {date}</Text>)}
                </View>
              </View>;
            })}
          </View>
          {borrowing.borrowing_notes ? <Text style={{ color: palette.text, lineHeight: 20 }}>Catatan: {borrowing.borrowing_notes}</Text> : null}
          {borrowing.borrowing_fine ? <Text style={{ color: palette.danger }}>Denda: Rp{borrowing.borrowing_fine}</Text> : null}
        </View>;
      }}
    />
  </Page>;
};

export default HistoryPage;
