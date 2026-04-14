import type { WoodColorId, ShelfStyleId } from "./types";

export type DecorationSize = "small" | "topper" | "big";

export type ShopItem =
  | {
      kind: "decoration";
      id: string;
      name: string;
      price: number;
      size: DecorationSize;
      sprite: string;
    }
  | {
      kind: "wood_color";
      id: string;
      name: string;
      price: number;
      wood_color_id: WoodColorId;
    }
  | {
      kind: "shelf_style";
      id: string;
      name: string;
      price: number;
      shelf_style_id: ShelfStyleId;
    };

export const SHOP_CATALOG: ShopItem[] = [
  // Decorations — small
  { kind: "decoration", id: "dec_bookend_owl", name: "Owl Bookend", price: 15, size: "small", sprite: "bookend_owl" },
  { kind: "decoration", id: "dec_succulent", name: "Potted Succulent", price: 20, size: "small", sprite: "succulent" },
  { kind: "decoration", id: "dec_candle", name: "Beeswax Candle", price: 18, size: "small", sprite: "candle" },
  { kind: "decoration", id: "dec_coffee_mug", name: "Chipped Coffee Mug", price: 15, size: "small", sprite: "mug" },

  // Decorations — toppers
  { kind: "decoration", id: "dec_reading_lamp", name: "Reading Lamp", price: 30, size: "topper", sprite: "lamp" },
  { kind: "decoration", id: "dec_framed_landscape", name: "Framed Landscape", price: 35, size: "topper", sprite: "frame_landscape" },
  { kind: "decoration", id: "dec_tall_fern", name: "Tall Fern", price: 40, size: "topper", sprite: "fern" },
  { kind: "decoration", id: "dec_clock", name: "Wooden Clock", price: 45, size: "topper", sprite: "clock" },
  { kind: "decoration", id: "dec_owl_figurine", name: "Owl Figurine", price: 30, size: "topper", sprite: "owl" },
  { kind: "decoration", id: "dec_paper_stack", name: "Stack of Papers", price: 20, size: "topper", sprite: "papers" },

  // Decorations — big
  { kind: "decoration", id: "dec_sleeping_cat", name: "Sleeping Cat", price: 70, size: "big", sprite: "cat" },
  { kind: "decoration", id: "dec_globe", name: "Brass Globe", price: 60, size: "big", sprite: "globe" },
  { kind: "decoration", id: "dec_tea_set", name: "Tea Set", price: 55, size: "big", sprite: "tea_set" },

  // Premium
  { kind: "decoration", id: "dec_crystal_lamp", name: "Crystal Lamp", price: 120, size: "topper", sprite: "crystal_lamp" },
  { kind: "decoration", id: "dec_ornate_bookends", name: "Ornate Bookend Pair", price: 110, size: "small", sprite: "bookends_ornate" },

  // Wood colors
  { kind: "wood_color", id: "wood_cherry", name: "Cherry", price: 75, wood_color_id: "cherry" },
  { kind: "wood_color", id: "wood_ebony", name: "Ebony", price: 100, wood_color_id: "ebony" },
  { kind: "wood_color", id: "wood_driftwood", name: "Weathered Driftwood", price: 100, wood_color_id: "driftwood" },
  { kind: "wood_color", id: "wood_painted_white", name: "Painted White", price: 75, wood_color_id: "painted_white" },
  { kind: "wood_color", id: "wood_moss", name: "Moss Green", price: 100, wood_color_id: "moss" },

  // Shelf styles
  { kind: "shelf_style", id: "style_cottage", name: "Cottage", price: 100, shelf_style_id: "cottage" },
  { kind: "shelf_style", id: "style_modern", name: "Modern", price: 100, shelf_style_id: "modern" },
  { kind: "shelf_style", id: "style_fantasy", name: "Fantasy", price: 150, shelf_style_id: "fantasy" },
  { kind: "shelf_style", id: "style_industrial", name: "Industrial", price: 150, shelf_style_id: "industrial" },
];

const BY_ID = new Map<string, ShopItem>(SHOP_CATALOG.map((i) => [i.id, i]));

export function getShopItem(id: string): ShopItem | undefined {
  return BY_ID.get(id);
}

export function shopItemsByKind<K extends ShopItem["kind"]>(
  kind: K,
): Extract<ShopItem, { kind: K }>[] {
  return SHOP_CATALOG.filter((i) => i.kind === kind) as Extract<
    ShopItem,
    { kind: K }
  >[];
}

// Starter items every user has access to without buying.
export const STARTER_WOOD_COLORS: WoodColorId[] = ["oak", "walnut", "ashwood"];
export const STARTER_SHELF_STYLES: ShelfStyleId[] = ["classic", "rustic"];
