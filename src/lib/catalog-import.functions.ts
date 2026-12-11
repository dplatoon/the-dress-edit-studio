import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { asWardrobeItem, selectNewDresses, storeForUrl } from "./catalog-import";
import type { WardrobeItem } from "./wardrobe";

const inputSchema = z.object({
  url: z.string().url().max(2000).refine((url) => Boolean(storeForUrl(url)), "Choose a supported retailer URL."),
  existingUrls: z.array(z.string().max(2000)).max(1000),
});

export const importCatalogDresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof inputSchema>) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<{ items: WardrobeItem[]; credits: number | null; skipped: number; error: string | null }> => {
    const apiKey = process.env['FIRECRAWL_API_KEY'];
    const lovableKey = process.env['LOVABLE_API_KEY'];
    const empty = { items: [], credits: null, skipped: 0 };
    if (!apiKey || !lovableKey) return { ...empty, error: "Firecrawl is not connected to this app." };
    try {
      const response = await fetch("https://connector-gateway.lovable.dev/firecrawl/v2/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": apiKey },
        signal: AbortSignal.timeout(120_000),
        body: JSON.stringify({
          url: data.url, onlyMainContent: true,
          formats: [{ type: "json", prompt: `Extract up to 15 actual women's dresses or evening gowns visible on this retailer page. Copy exact product titles, product listing URLs, primary product-photo URLs, and displayed prices including currency. Do not invent products, prices, or URLs. Do not include accessories or banners. Use null when price is missing. Prefer products not in this list: ${JSON.stringify(data.existingUrls.filter((url) => storeForUrl(url)?.host === storeForUrl(data.url)?.host))}`,
            schema: { type: "object", properties: { dresses: { type: "array", items: { type: "object", properties: {
              name: { type: "string" }, productUrl: { type: "string" }, image: { type: "string" }, price: { type: ["string", "null"] }, category: { type: "string", enum: ["Dresses", "Eveningwear"] },
            }, required: ["name", "productUrl", "image", "price", "category"] } } }, required: ["dresses"] },
          }],
        }),
      });
      if (!response.ok) {
        const body = await response.text();
        console.error(`Firecrawl import failed [${response.status}]: ${body}`);
        return { ...empty, error: `Firecrawl could not read this store (${response.status}): ${body.slice(0, 800)}` };
      }
      const payload = await response.json() as { success?: boolean; error?: string; creditsUsed?: number; data?: { creditsUsed?: number; json?: { dresses?: unknown } } };
      const usage = payload.creditsUsed ?? payload.data?.creditsUsed;
      const credits = typeof usage === "number" && Number.isFinite(usage) ? usage : null;
      if (!payload.success) return { ...empty, credits, error: payload.error ?? "Firecrawl did not return this store's listings." };
      const listings = selectNewDresses(payload.data?.json?.dresses, data.url, data.existingUrls);
      const items: WardrobeItem[] = [];
      // Download only retailer/CDN images, never arbitrary hosts or private addresses.
      const imageHosts = ["fashionnova.com", "shopify.com", "shopifycdn.com", "myntassets.com", "savana.com", "urbanic.com", "dreamsfashionbd.com", "cloudfront.net"];
      for (const listing of listings) {
        try {
          let imageUrl = listing.image;
          let imageResponse: Response | undefined;
          for (let redirects = 0; redirects < 4; redirects += 1) {
            const url = new URL(imageUrl);
            if (url.protocol !== "https:" || url.username || url.password || url.port || !imageHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) throw new Error("Unsupported product-photo host.");
            imageResponse = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
            if (imageResponse.status >= 300 && imageResponse.status < 400) {
              const location = imageResponse.headers.get("location");
              await imageResponse.body?.cancel();
              if (!location) throw new Error("Missing image redirect.");
              imageUrl = new URL(location, url).toString();
              continue;
            }
            break;
          }
          const type = imageResponse?.headers.get("content-type")?.split(";")[0];
          if (!imageResponse?.ok || !type || !["image/jpeg", "image/png", "image/webp"].includes(type) || !imageResponse.body) throw new Error("Product photo unavailable.");
          const reader = imageResponse.body.getReader();
          const chunks: Uint8Array[] = [];
          let size = 0;
          try {
            while (true) {
              const part = await reader.read();
              if (part.done) break;
              size += part.value.byteLength;
              if (size > 2 * 1024 * 1024) throw new Error("Product photo too large.");
              chunks.push(part.value);
            }
          } finally { await reader.cancel().catch(() => {}); }
          if (!size) throw new Error("Empty product photo.");
          let binary = "";
          for (const chunk of chunks) for (let start = 0; start < chunk.length; start += 32768) binary += String.fromCharCode(...chunk.subarray(start, start + 32768));
          items.push(asWardrobeItem(listing, `data:${type};base64,${btoa(binary)}`));
        } catch (error) { console.warn("Skipped a product with an unavailable photo:", error instanceof Error ? error.message : "Image download failed"); }
      }
      return { items, credits, skipped: listings.length - items.length, error: items.length ? null : "No new dresses with downloadable product photos were found. Try another collection or a product listing." };
    } catch (error) {
      console.error("Firecrawl import failed:", error);
      return { ...empty, error: "The store import did not finish. Try again later; this request may still have used credits." };
    }
  });