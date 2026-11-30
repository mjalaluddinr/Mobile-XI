import { supabase } from "@/lib/supabase";

export type BorrowingItem = { bookId: string; quantity: number };

export const createBorrowing = async (items: BorrowingItem[], notes: string) => {
  const cleanNotes = notes.trim() || null;
  const result = await supabase.rpc("create_borrowing_multi", {
    p_items: items.map(({ bookId, quantity }) => ({ book_id: bookId, quantity })),
    p_notes: cleanNotes,
  });
  if (!result.error) return result.data;

  // Keep the existing one-book flow available until the multi-book SQL is deployed.
  if (result.error.code !== "PGRST202") throw result.error;
  if (items.length === 1) {
    const legacy = await supabase.rpc("create_borrowing", {
      p_book_id: items[0].bookId,
      p_quantity: items[0].quantity,
      p_notes: cleanNotes,
    });
    if (!legacy.error) return legacy.data;
    if (legacy.error.code !== "PGRST202") throw legacy.error;
    throw new Error("Fitur peminjaman belum terpasang di Supabase. Terapkan migrasi database PustakaOne terlebih dahulu.");
  }

  throw new Error("Peminjaman beberapa buku belum aktif di Supabase. Jalankan 20261129150000_multi_book_partial_returns.sql melalui SQL Editor.");
};

export const listMyBorrowings = async (userId: string) => {
  const result = await supabase
    .from("borrowings")
    .select(
      `borrowing_id, borrowing_isreturned, borrowing_notes, borrowing_fine,
       borrowing_created_at, borrowing_approved_at, borrowing_status,
       borrowing_details(detail_id, detail_quantity, detail_isreturned, detail_borrowed_at, detail_returned_at,
         books(book_id, book_name, book_img))`,
    )
    .eq("borrowing_user_id", userId)
    .order("borrowing_created_at", { ascending: false, nullsFirst: false });
  if (!result.error) return result.data;

  // Older Supabase projects may not have applied the per-copy return migration yet.
  // Fall back only for missing-schema errors; permission and network errors must stay visible.
  if (result.error.code !== "PGRST204" && result.error.code !== "42703") {
    throw result.error;
  }

  const legacy = await supabase
    .from("borrowings")
    .select(
      `borrowing_id, borrowing_isreturned, borrowing_notes, borrowing_fine,
       borrowing_details(detail_id, detail_quantity, books(book_id, book_name, book_img))`,
    )
    .eq("borrowing_user_id", userId);
  if (legacy.error) throw legacy.error;
  return legacy.data.map((borrowing) => ({
    ...borrowing,
    borrowing_created_at: null,
    borrowing_approved_at: null,
    borrowing_status: borrowing.borrowing_isreturned ? "returned" as const : "borrowed" as const,
    borrowing_details: borrowing.borrowing_details?.map((detail) => ({
      ...detail,
      // Legacy completed borrowings have no stored return date to display.
      detail_isreturned: borrowing.borrowing_isreturned,
      detail_borrowed_at: null,
      detail_returned_at: null,
    })) ?? null,
  }));
};
