export type Shelf = "read" | "tbr";

export type Book = {
  id: string;
  user_id: string;
  shelf: Shelf;
  position: number;
  google_books_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  description: string | null;
  rating: number | null;
  review: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
};

export type GoogleBookResult = {
  google_books_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  description: string | null;
};
