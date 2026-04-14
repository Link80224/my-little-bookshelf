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

export type WoodColorId =
  | "oak"
  | "walnut"
  | "ashwood"
  | "cherry"
  | "ebony"
  | "driftwood"
  | "painted_white"
  | "moss";

export type ShelfStyleId =
  | "classic"
  | "rustic"
  | "cottage"
  | "modern"
  | "fantasy"
  | "industrial";

export type UserProfile = {
  user_id: string;
  coins: number;
  wood_color: WoodColorId;
  shelf_style: ShelfStyleId;
  hide_decorations: boolean;
  last_login_bonus_date: string | null;
  created_at: string;
};

export type InventoryItem = {
  id: string;
  user_id: string;
  item_id: string;
  acquired_at: string;
  placed_on_shelf: Shelf | null;
  placed_position: string | null;
};

export type CoinTransaction = {
  id: string;
  user_id: string;
  delta: number;
  reason: string;
  related_book_id: string | null;
  created_at: string;
};
