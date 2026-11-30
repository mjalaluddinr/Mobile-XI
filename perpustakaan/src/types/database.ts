export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert, Update = Partial<Insert>, Relationships = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

type BookRow = {
  book_id: string;
  book_category_id: string | null;
  book_publisher_id: string | null;
  book_shelf_id: string | null;
  book_author_id: string | null;
  book_name: string;
  book_isbn: string;
  book_stock: number;
  book_description: string;
  book_img: string;
};

type BookInsert = Omit<BookRow, "book_id"> & { book_id?: string };

export interface Database {
  public: {
    Tables: {
      users: Table<
        {
          users_id: string;
          firstname: string;
          lastname: string;
          username: string;
          email: string;
          isadmin: boolean;
        },
        {
          users_id?: string;
          firstname: string;
          lastname: string;
          username: string;
          email: string;
          isadmin?: boolean;
        },
        {
          firstname?: string;
          lastname?: string;
          username?: string;
        }
      >;
      books: Table<
        BookRow,
        BookInsert,
        Partial<BookInsert>,
        [
          {
            foreignKeyName: "fk_books_category";
            columns: ["book_category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["category_id"];
          },
          {
            foreignKeyName: "fk_books_publisher";
            columns: ["book_publisher_id"];
            isOneToOne: false;
            referencedRelation: "publishers";
            referencedColumns: ["publisher_id"];
          },
          {
            foreignKeyName: "fk_books_shelf";
            columns: ["book_shelf_id"];
            isOneToOne: false;
            referencedRelation: "shelfs";
            referencedColumns: ["shelf_id"];
          },
          {
            foreignKeyName: "fk_books_author";
            columns: ["book_author_id"];
            isOneToOne: false;
            referencedRelation: "authors";
            referencedColumns: ["author_id"];
          },
        ]
      >;
      categories: Table<
        { category_id: string; category_name: string; category_description: string | null },
        { category_id?: string; category_name: string; category_description?: string | null }
      >;
      authors: Table<
        { author_id: string; author_name: string; author_description: string | null },
        { author_id?: string; author_name: string; author_description?: string | null }
      >;
      publishers: Table<
        { publisher_id: string; publisher_name: string; publisher_description: string | null },
        { publisher_id?: string; publisher_name: string; publisher_description?: string | null }
      >;
      shelfs: Table<
        { shelf_id: string; shelf_name: string; shelf_position: string },
        { shelf_id?: string; shelf_name: string; shelf_position: string }
      >;
      borrowings: Table<
        {
          borrowing_id: string;
          borrowing_user_id: string | null;
          borrowing_isreturned: boolean;
          borrowing_notes: string | null;
          borrowing_fine: number | null;
          borrowing_created_at: string;
          borrowing_approved_at: string | null;
          borrowing_status: "pending" | "borrowed" | "returned";
        },
        {
          borrowing_id?: string;
          borrowing_user_id?: string | null;
          borrowing_isreturned?: boolean;
          borrowing_notes?: string | null;
          borrowing_fine?: number | null;
          borrowing_created_at?: string;
          borrowing_approved_at?: string | null;
          borrowing_status?: "pending" | "borrowed" | "returned";
        },
        Partial<{
          borrowing_isreturned: boolean;
          borrowing_notes: string | null;
          borrowing_fine: number | null;
          borrowing_approved_at: string | null;
          borrowing_status: "pending" | "borrowed" | "returned";
        }>,
        [
          {
            foreignKeyName: "fk_borrowings_user";
            columns: ["borrowing_user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["users_id"];
          },
        ]
      >;
      borrowing_details: Table<
        {
          detail_id: string;
          detail_book_id: string | null;
          detail_borrowing_id: string | null;
          detail_quantity: number;
          detail_isreturned: boolean;
          detail_borrowed_at: string | null;
          detail_returned_at: string | null;
        },
        {
          detail_id?: string;
          detail_book_id?: string | null;
          detail_borrowing_id?: string | null;
          detail_quantity: number;
          detail_isreturned?: boolean;
          detail_borrowed_at?: string | null;
          detail_returned_at?: string | null;
        },
        Partial<{ detail_quantity: number; detail_isreturned: boolean; detail_borrowed_at: string | null; detail_returned_at: string | null }>,
        [
          {
            foreignKeyName: "fk_borrowing_details_book";
            columns: ["detail_book_id"];
            isOneToOne: false;
            referencedRelation: "books";
            referencedColumns: ["book_id"];
          },
          {
            foreignKeyName: "fk_borrowing_details_borrowing";
            columns: ["detail_borrowing_id"];
            isOneToOne: false;
            referencedRelation: "borrowings";
            referencedColumns: ["borrowing_id"];
          },
        ]
      >;
    };
    Views: Record<string, never>;
    Functions: {
      create_borrowing: {
        Args: { p_book_id: string; p_quantity: number; p_notes?: string | null };
        Returns: string;
      };
      return_borrowing: { Args: { p_borrowing_id: string }; Returns: undefined };
      create_borrowing_multi: { Args: { p_items: Json; p_notes?: string | null }; Returns: string };
      approve_borrowing: { Args: { p_borrowing_id: string }; Returns: undefined };
      return_borrowing_detail: { Args: { p_detail_id: string }; Returns: undefined };
      is_library_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
