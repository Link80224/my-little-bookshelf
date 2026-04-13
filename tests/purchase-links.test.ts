import { describe, it, expect } from "vitest";
import { buildPurchaseLinks } from "@/lib/purchase-links";

describe("buildPurchaseLinks", () => {
  it("builds Amazon, Kindle, and Audible search URLs", () => {
    const links = buildPurchaseLinks("The Night Circus", "Erin Morgenstern");
    expect(links.amazon).toBe("https://www.amazon.com/s?k=The+Night+Circus+Erin+Morgenstern");
    expect(links.kindle).toBe("https://www.amazon.com/s?k=The+Night+Circus+Erin+Morgenstern&i=digital-text");
    expect(links.audible).toBe("https://www.audible.com/search?keywords=The+Night+Circus+Erin+Morgenstern");
  });
});
