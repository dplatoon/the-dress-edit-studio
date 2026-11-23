import retailerCatalog from "./retailer-catalog.json";

export type WardrobeCategory = "Dresses" | "Eveningwear" | "Swimwear";

export type WardrobeItem = {
  id: string;
  name: string;
  category: WardrobeCategory;
  note: string;
  cut: string;
  fabric: string;
  color: string;
  image: string;
  sourceName?: string;
  productUrl?: string;
  price?: string;
};

export type StudioModel = {
  id: string;
  name: string;
  note: string;
  image: string;
};

export const CATEGORIES: Array<"All pieces" | WardrobeCategory> = [
  "All pieces",
  "Dresses",
  "Eveningwear",
  "Swimwear",
];

export const GARMENT_CUTS = [
  "bodycon mini",
  "wrap midi",
  "slip dress",
  "column gown",
  "one-piece swimsuit",
  "two-piece bikini",
  "other silhouette",
] as const;

export const GARMENT_FABRICS = [
  "silk",
  "satin",
  "sequins",
  "cotton",
  "jersey",
  "swim stretch",
  "other fabric",
] as const;

const STUDIO_ITEMS: WardrobeItem[] = [
  {
    id: "rouge-mini",
    name: "Ruby Sequin Mini",
    category: "Dresses",
    note: "A little after-dark sparkle",
    cut: "fitted square-neck mini dress",
    fabric: "ruby-red sequins",
    color: "Ruby",
    image: "/try-on/garments/rouge-sequin-mini.jpg",
  },
  {
    id: "marigold-wrap",
    name: "Marigold Wrap",
    category: "Dresses",
    note: "Soft shape, sunlit color",
    cut: "flutter-sleeve wrap midi dress",
    fabric: "matte cotton-silk",
    color: "Marigold",
    image: "/try-on/garments/marigold-wrap-midi.jpg",
  },
  {
    id: "nocturne-gown",
    name: "Nocturne Column Gown",
    category: "Eveningwear",
    note: "A quiet kind of drama",
    cut: "floor-length column gown with a cowl neckline",
    fabric: "black satin",
    color: "Midnight",
    image: "/try-on/garments/nocturne-column-gown.jpg",
  },
  {
    id: "emerald-slip",
    name: "Emerald Bias Slip",
    category: "Eveningwear",
    note: "Liquid silk, easy movement",
    cut: "ankle-length bias-cut slip gown",
    fabric: "emerald silk",
    color: "Emerald",
    image: "/try-on/garments/emerald-bias-slip.jpg",
  },
  {
    id: "cobalt-one-piece",
    name: "Cobalt One-Piece",
    category: "Swimwear",
    note: "Sculpted lines for the water",
    cut: "square-neck one-piece swimsuit",
    fabric: "cobalt-blue swim stretch",
    color: "Cobalt",
    image: "/try-on/garments/cobalt-one-piece.jpg",
  },
  {
    id: "teal-bikini",
    name: "Sea Glass Bikini",
    category: "Swimwear",
    note: "Two-piece with a coral finish",
    cut: "triangle bikini with high-waisted bottoms",
    fabric: "teal-and-coral swim stretch",
    color: "Sea glass",
    image: "/try-on/garments/teal-bikini-set.jpg",
  },
];

const RETAILER_ITEMS: WardrobeItem[] = retailerCatalog.map((item) => ({
  id: item.id,
  name: item.name,
  category: item.category === "Eveningwear" ? "Eveningwear" : "Dresses",
  note: item.sourceName,
  cut: "the silhouette shown in the store photo",
  fabric: "the fabric shown in the store photo",
  color: "the colors shown in the store photo",
  image: item.image,
  sourceName: item.sourceName,
  productUrl: item.productUrl,
  ...(item.price ? { price: item.price } : {}),
}));

export const WARDROBE_ITEMS: WardrobeItem[] = [...STUDIO_ITEMS, ...RETAILER_ITEMS];

export const STUDIO_MODELS: StudioModel[] = [
  {
    id: "amara",
    name: "Amara",
    note: "Natural curls · curvy",
    image: "/try-on/models/amara.jpg",
  },
  {
    id: "mina",
    name: "Mina",
    note: "Sleek bun · petite",
    image: "/try-on/models/mina.jpg",
  },
  {
    id: "elena",
    name: "Elena",
    note: "Dark waves · mid-size",
    image: "/try-on/models/elena.jpg",
  },
  {
    id: "nia",
    name: "Nia",
    note: "Coils · plus-size",
    image: "/try-on/models/nia.jpg",
  },
];

export function isWardrobeCategory(value: string): value is WardrobeCategory {
  return value === "Dresses" || value === "Eveningwear" || value === "Swimwear";
}

export function isGarmentCut(value: string): value is (typeof GARMENT_CUTS)[number] {
  return GARMENT_CUTS.some((cut) => cut === value);
}

export function isGarmentFabric(value: string): value is (typeof GARMENT_FABRICS)[number] {
  return GARMENT_FABRICS.some((fabric) => fabric === value);
}