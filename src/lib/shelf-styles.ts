import type { ShelfStyleId } from "./types";

export type ShelfStylePreset = {
  id: ShelfStyleId;
  name: string;
  className: string;
};

export const SHELF_STYLES: Record<ShelfStyleId, ShelfStylePreset> = {
  classic: { id: "classic", name: "Classic Plank", className: "shelf-classic" },
  rustic: { id: "rustic", name: "Rustic", className: "shelf-rustic" },
  cottage: { id: "cottage", name: "Cottage", className: "shelf-cottage" },
  modern: { id: "modern", name: "Modern", className: "shelf-modern" },
  fantasy: { id: "fantasy", name: "Fantasy", className: "shelf-fantasy" },
  industrial: {
    id: "industrial",
    name: "Industrial",
    className: "shelf-industrial",
  },
};

export function getShelfStyle(id: ShelfStyleId): ShelfStylePreset {
  return SHELF_STYLES[id] ?? SHELF_STYLES.classic;
}
