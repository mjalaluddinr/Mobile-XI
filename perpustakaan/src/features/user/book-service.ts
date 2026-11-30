import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";
import type { QueryData } from "@supabase/supabase-js";

export type BookRow = Database["public"]["Tables"]["books"]["Row"];
export type BookCategory = Database["public"]["Tables"]["categories"]["Row"];

const BOOK_FIELDS = `
  book_id, book_category_id, book_publisher_id, book_shelf_id, book_author_id,
  book_name, book_isbn, book_stock, book_description, book_img,
  categories(category_name),
  authors(author_name),
  publishers(publisher_name),
  shelfs(shelf_name, shelf_position)
` as const;

const bookQuery = () => supabase.from("books").select(BOOK_FIELDS);
export type BookWithRelations = QueryData<ReturnType<typeof bookQuery>>[number];

export const listBookCategories = async (): Promise<BookCategory[]> => {
  const { data, error } = await supabase
    .from("categories")
    .select("category_id, category_name, category_description")
    .order("category_name");
  if (error) throw error;
  return data;
};

export const listFeaturedBooks = async (limit = 6): Promise<BookWithRelations[]> => {
  const { data, error } = await bookQuery().order("book_name").limit(limit);
  if (error) throw error;
  return data;
};

const listBooksByIds = async (
  column: "book_category_id" | "book_author_id" | "book_publisher_id",
  ids: string[],
  categoryId?: string,
): Promise<BookWithRelations[]> => {
  if (ids.length === 0) return [];
  let query = bookQuery().in(column, ids).order("book_name");
  if (categoryId) query = query.eq("book_category_id", categoryId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
};

export const listBooks = async (search = "", categoryId?: string) => {
  const term = search.trim();
  if (!term) {
    let query = bookQuery().order("book_name");
    if (categoryId) query = query.eq("book_category_id", categoryId);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  // ASVS 1.2.4: search values are sent through the parameterized Supabase query builder.
  const pattern = `%${term}%`;
  const makeBookSearch = (column: "book_name" | "book_isbn") => {
    let query = bookQuery().ilike(column, pattern).order("book_name");
    if (categoryId) query = query.eq("book_category_id", categoryId);
    return query;
  };
  const [titleMatches, isbnMatches, categories, authors, publishers] = await Promise.all([
    makeBookSearch("book_name"),
    makeBookSearch("book_isbn"),
    supabase.from("categories").select("category_id").ilike("category_name", pattern),
    supabase.from("authors").select("author_id").ilike("author_name", pattern),
    supabase.from("publishers").select("publisher_id").ilike("publisher_name", pattern),
  ]);
  if (titleMatches.error) throw titleMatches.error;
  if (isbnMatches.error) throw isbnMatches.error;
  if (categories.error) throw categories.error;
  if (authors.error) throw authors.error;
  if (publishers.error) throw publishers.error;
  if (!titleMatches.data || !isbnMatches.data || !categories.data || !authors.data || !publishers.data) {
    throw new Error("Respons pencarian katalog tidak valid.");
  }

  const [categoryMatches, authorMatches, publisherMatches] = await Promise.all([
    listBooksByIds(
      "book_category_id",
      categories.data.map((category) => category.category_id),
      categoryId,
    ),
    listBooksByIds(
      "book_author_id",
      authors.data.map((author) => author.author_id),
      categoryId,
    ),
    listBooksByIds(
      "book_publisher_id",
      publishers.data.map((publisher) => publisher.publisher_id),
      categoryId,
    ),
  ]);
  const uniqueBooks = new Map<string, BookWithRelations>();
  for (const book of [...titleMatches.data, ...isbnMatches.data, ...categoryMatches, ...authorMatches, ...publisherMatches]) {
    uniqueBooks.set(book.book_id, book);
  }
  return Array.from(uniqueBooks.values()).sort((left, right) =>
    left.book_name.localeCompare(right.book_name, "id"),
  );
};

export const getBook = async (id: string) => {
  const { data, error } = await bookQuery().eq("book_id", id).single();
  if (error) throw error;
  return data;
};
