import { describe, expect, it } from "vitest";
import { selectNewDresses, storeForUrl, toLovableCredits, asWardrobeItem } from "@/lib/catalog-import";

const source = "https://www.fashionnova.com/collections/sexy-dresses";
const dress = { name: "Celine Dress", productUrl: "https://www.fashionnova.com/products/celine?utm_source=test", image: "https://cdn.shopify.com/celine.jpg", price: "$29.99", category: "Dresses" };

describe("Retailer dress imports", () => {
  it("imports dresses only from the four supported stores", () => {
    expect(storeForUrl(source)?.name).toBe("Fashion Nova");
    expect(storeForUrl("https://www.savana.com/search/result/dresses")?.name).toBe("Savana");
    expect(storeForUrl("https://www.myntra.com/sexy-dress")?.name).toBe("Myntra");
    expect(storeForUrl("https://dreamsfashionbd.com/product-category/night-dress/")?.name).toBe("Dreams Fashion BD");
    expect(storeForUrl("https://fashionnova.com.attacker.example/products/dress")).toBeUndefined();
    expect(storeForUrl("http://www.fashionnova.com")).toBeUndefined();
  });
  it("does not add existing products or duplicates", () => {
    expect(selectNewDresses([dress, dress], source, []).length).toBe(1);
    expect(selectNewDresses([dress], source, ["https://www.fashionnova.com/products/celine"])).toEqual([]);
  });
  it("preserves the listing price and real product URL", () => {
    const listing = selectNewDresses([dress], source, [])[0];
    if (!listing) throw new Error("Expected the valid dress");
    const item = asWardrobeItem(listing, "data:image/jpeg;base64,cGhvdG8=");
    expect(item.price).toBe("$29.99");
    expect(item.productUrl).toBe("https://www.fashionnova.com/products/celine");
    expect(item.sourceName).toBe("Fashion Nova");
    expect(item.image.startsWith("data:image/jpeg")).toBe(true);
  });
  it("does not fabricate a price when the retailer omits it", () => {
    const listing = selectNewDresses([{ ...dress, price: null }], source, [])[0];
    if (!listing) throw new Error("Expected the dress without a price");
    expect(asWardrobeItem(listing, "photo").price).toBeUndefined();
  });
  it("converts usage to Lovable credits for standard and Business plans", () => {
    expect(toLovableCredits(1000)).toEqual({ standard: 4, business: 2 });
  });
  it("rejects extracted listings from another store", () => {
    expect(selectNewDresses([{ ...dress, productUrl: "https://www.savana.com/details/dress" }], source, [])).toEqual([]);
  });
});