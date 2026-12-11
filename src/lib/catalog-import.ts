import { z } from "zod";
import type { WardrobeItem } from "./wardrobe";

export const IMPORT_STORES = [
  { name: "Fashion Nova", host: "fashionnova.com", url: "https://www.fashionnova.com/collections/sexy-dresses" },
  { name: "Savana", host: "savana.com", url: "https://www.savana.com/search/result/hot%20dresses%20for%20ladies" },
  { name: "Myntra", host: "myntra.com", url: "https://www.myntra.com/sexy-dress" },
  { name: "Dreams Fashion BD", host: "dreamsfashionbd.com", url: "https://dreamsfashionbd.com/product-category/night-dress/" },
] as const;

export const IMPORT_LIMIT = 5;
export function storeForUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
    return IMPORT_STORES.find((store) => url.hostname === store.host || url.hostname === `www.${store.host}`);
  } catch { return undefined; }
}

export function canonicalProductUrl(value: string) {
  const url = new URL(value);
  url.search = "";
  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

export const scrapedDressSchema = z.object({
  name: z.string().trim().min(2).max(200),
  productUrl: z.string().url().max(2000),
  image: z.string().url().max(4000),
  price: z.string().max(80).nullable().optional(),
  category: z.enum(["Dresses", "Eveningwear"]).default("Dresses"),
});

export const importedListingSchema = scrapedDressSchema.omit({ image: true }).extend({
  sourceName: z.string().max(80),
});

export function selectNewDresses(raw: unknown, sourceUrl: string, existingUrls: string[]) {
  const source = storeForUrl(sourceUrl);
  if (!source || !Array.isArray(raw)) return [];
  const seen = new Set(existingUrls.filter((url) => storeForUrl(url)).map(canonicalProductUrl));
  return raw.flatMap((entry) => {
    const parsed = scrapedDressSchema.safeParse(entry);
    if (!parsed.success || storeForUrl(parsed.data.productUrl)?.host !== source.host) return [];
    const productUrl = canonicalProductUrl(parsed.data.productUrl);
    if (seen.has(productUrl)) return [];
    seen.add(productUrl);
    return [{ ...parsed.data, productUrl, sourceName: source.name }];
  }).slice(0, IMPORT_LIMIT);
}

export function asWardrobeItem(listing: ReturnType<typeof selectNewDresses>[number], image: string): WardrobeItem {
  return {
    id: `imported-${encodeURIComponent(listing.productUrl)}`,
    name: listing.name, category: listing.category, note: listing.sourceName,
    cut: "the silhouette shown in the store photo", fabric: "the fabric shown in the store photo",
    color: "the colors shown in the store photo", image, sourceName: listing.sourceName,
    productUrl: listing.productUrl, ...(listing.price ? { price: listing.price } : {}),
  };
}

export function toLovableCredits(firecrawlCredits: number) {
  return { standard: firecrawlCredits * 0.004, business: firecrawlCredits * 0.002 };
}