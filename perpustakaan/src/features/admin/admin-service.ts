import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";

export type BookInput = Database["public"]["Tables"]["books"]["Insert"];
export type ReferenceKind = "categories" | "authors" | "publishers" | "shelfs";

export interface ReferenceItem {
  id: string;
  name: string;
  detail: string;
}

export const listReferences = async (
  kind: ReferenceKind,
  search = "",
): Promise<ReferenceItem[]> => {
  const pattern = search.trim() ? `%${search.trim()}%` : "";
  if (kind === "categories") {
    let query = supabase.from("categories").select("*").order("category_name");
    if (pattern) query = query.ilike("category_name", pattern);
    const { data, error } = await query;
    if (error) throw error;
    return data.map((item) => ({
      id: item.category_id,
      name: item.category_name,
      detail: item.category_description ?? "",
    }));
  }
  if (kind === "authors") {
    let query = supabase.from("authors").select("*").order("author_name");
    if (pattern) query = query.ilike("author_name", pattern);
    const { data, error } = await query;
    if (error) throw error;
    return data.map((item) => ({
      id: item.author_id,
      name: item.author_name,
      detail: item.author_description ?? "",
    }));
  }
  if (kind === "publishers") {
    let query = supabase.from("publishers").select("*").order("publisher_name");
    if (pattern) query = query.ilike("publisher_name", pattern);
    const { data, error } = await query;
    if (error) throw error;
    return data.map((item) => ({
      id: item.publisher_id,
      name: item.publisher_name,
      detail: item.publisher_description ?? "",
    }));
  }
  let query = supabase.from("shelfs").select("*").order("shelf_name");
  if (pattern) query = query.ilike("shelf_name", pattern);
  const { data, error } = await query;
  if (error) throw error;
  return data.map((item) => ({
    id: item.shelf_id,
    name: item.shelf_name,
    detail: item.shelf_position,
  }));
};

export const saveReference = async (
  kind: ReferenceKind,
  name: string,
  detail: string,
  id?: string,
) => {
  if (kind === "categories") {
    const values = { category_name: name, category_description: detail || null };
    const result = id
      ? await supabase.from("categories").update(values).eq("category_id", id)
      : await supabase.from("categories").insert(values);
    const { error } = result;
    if (error) throw error;
    return;
  }
  if (kind === "authors") {
    const values = { author_name: name, author_description: detail || null };
    const result = id
      ? await supabase.from("authors").update(values).eq("author_id", id)
      : await supabase.from("authors").insert(values);
    const { error } = result;
    if (error) throw error;
    return;
  }
  if (kind === "publishers") {
    const values = { publisher_name: name, publisher_description: detail || null };
    const result = id
      ? await supabase.from("publishers").update(values).eq("publisher_id", id)
      : await supabase.from("publishers").insert(values);
    const { error } = result;
    if (error) throw error;
    return;
  }
  const values = { shelf_name: name, shelf_position: detail };
  const result = id
    ? await supabase.from("shelfs").update(values).eq("shelf_id", id)
    : await supabase.from("shelfs").insert(values);
  const { error } = result;
  if (error) throw error;
};

export const deleteReference = async (kind: ReferenceKind, id: string) => {
  if (kind === "categories") {
    const { error } = await supabase.from("categories").delete().eq("category_id", id);
    if (error) throw error;
  } else if (kind === "authors") {
    const { error } = await supabase.from("authors").delete().eq("author_id", id);
    if (error) throw error;
  } else if (kind === "publishers") {
    const { error } = await supabase.from("publishers").delete().eq("publisher_id", id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("shelfs").delete().eq("shelf_id", id);
    if (error) throw error;
  }
};

export const getDashboardCounts = async () => {
  const [books, borrowings, pending] = await Promise.all([
    supabase.from("books").select("book_id", { count: "exact", head: true }),
    supabase.from("borrowings").select("borrowing_id", { count: "exact", head: true }),
    supabase
      .from("borrowings")
      .select("borrowing_id", { count: "exact", head: true })
      .eq("borrowing_isreturned", false),
  ]);
  for (const result of [books, borrowings, pending]) {
    if (result.error) throw result.error;
  }
  return {
    books: books.count ?? 0,
    borrowings: borrowings.count ?? 0,
    pending: pending.count ?? 0,
  };
};

export const saveBook = async (book: BookInput, id?: string) => {
  const query = id
    ? supabase.from("books").update(book).eq("book_id", id)
    : supabase.from("books").insert(book);
  const { error } = await query;
  if (error) throw error;
};

export const deleteBook = async (id: string) => {
  const { error } = await supabase.from("books").delete().eq("book_id", id);
  if (error) throw error;
};

export const uploadBookCover = async (uri: string, mimeType: string) => {
  if (!mimeType.startsWith("image/")) {
    throw new Error("Pilih berkas gambar untuk sampul buku.");
  }

  const response = await fetch(uri);
  if (!response.ok) throw new Error("Gambar dari perangkat tidak dapat dibaca.");
  const file = await response.blob();
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Ukuran gambar maksimal 8 MB.");
  }

  const extension = mimeType.toLowerCase() === "image/jpeg"
    ? "jpg"
    : mimeType.split("/")[1]?.replace(/[^a-z0-9]/g, "") || "img";
  const path = `covers/${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}.${extension}`;
  const { error } = await supabase.storage.from("book-covers").upload(path, file, {
    contentType: mimeType,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;

  return {
    path,
    publicUrl: supabase.storage.from("book-covers").getPublicUrl(path).data.publicUrl,
  };
};

export const deleteBookCover = async (path: string) => {
  const { error } = await supabase.storage.from("book-covers").remove([path]);
  if (error) throw error;
};

export const listAllBorrowings = async () => {
  const { data, error } = await supabase
    .from("borrowings")
    .select(
      `borrowing_id, borrowing_user_id, borrowing_isreturned, borrowing_notes, borrowing_fine,
      borrowing_created_at, borrowing_approved_at, borrowing_status,
      users(firstname, lastname, email),
      borrowing_details(detail_id, detail_quantity, detail_isreturned, detail_borrowed_at, detail_returned_at,
        books(book_id, book_name, book_img))`,
    );
  if (error) throw error;
  return data;
};

export const approveBorrowing = async (borrowingId: string) => {
  const { error } = await supabase.rpc("approve_borrowing", { p_borrowing_id: borrowingId });
  if (error) throw error;
};

export const returnBorrowing = async (borrowingId: string) => {
  const { error } = await supabase.rpc("return_borrowing", { p_borrowing_id: borrowingId });
  if (error) throw error;
};

export const returnBorrowingDetail = async (detailId: string) => {
  const { error } = await supabase.rpc("return_borrowing_detail", { p_detail_id: detailId });
  if (error) throw error;
};
