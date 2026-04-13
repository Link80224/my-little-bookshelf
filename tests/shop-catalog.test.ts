import { describe, it, expect } from "vitest";
import {
  SHOP_CATALOG,
  getShopItem,
  shopItemsByKind,
} from "@/lib/shop-catalog";

describe("shop catalog", () => {
  it("has at least 15 decorations", () => {
    const decorations = shopItemsByKind("decoration");
    expect(decorations.length).toBeGreaterThanOrEqual(15);
  });

  it("has decorations of all three sizes", () => {
    const decorations = shopItemsByKind("decoration");
    const sizes = new Set(decorations.map((d) => d.size));
    expect(sizes).toEqual(new Set(["small", "topper", "big"]));
  });

  it("wood colors and shelf styles are all priced", () => {
    const woods = shopItemsByKind("wood_color");
    const styles = shopItemsByKind("shelf_style");
    expect(woods.length).toBeGreaterThan(0);
    expect(styles.length).toBeGreaterThan(0);
    for (const item of [...woods, ...styles]) {
      expect(item.price).toBeGreaterThan(0);
    }
  });

  it("getShopItem returns undefined for unknown ids", () => {
    expect(getShopItem("definitely_not_an_item")).toBeUndefined();
  });

  it("getShopItem finds a known item", () => {
    const first = SHOP_CATALOG[0];
    expect(getShopItem(first.id)?.id).toBe(first.id);
  });
});
