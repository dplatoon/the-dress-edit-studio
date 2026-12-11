import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { WARDROBE_ITEMS, type WardrobeItem } from "@/lib/wardrobe";
import { readImportedPieces, saveImportedPieces } from "@/lib/imported-wardrobe-store";

type WardrobeContextValue = {
  items: WardrobeItem[];
  storageError: string;
  addPieces: (pieces: WardrobeItem[]) => Promise<number>;
};
const WardrobeContext = createContext<WardrobeContextValue | undefined>(undefined);

export function WardrobeProvider({ children }: { children: ReactNode }) {
  const [imported, setImported] = useState<WardrobeItem[]>([]);
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    let active = true;
    void readImportedPieces().then((pieces) => { if (active) setImported(pieces); })
      .catch((error: unknown) => { if (active) setStorageError(error instanceof Error ? error.message : "Saved dresses are unavailable."); });
    return () => { active = false; };
  }, []);
  const items = useMemo(() => [...imported, ...WARDROBE_ITEMS], [imported]);
  async function addPieces(pieces: WardrobeItem[]) {
    const existing = new Set(items.map((item) => item.productUrl).filter(Boolean));
    const fresh = pieces.filter((piece) => !existing.has(piece.productUrl));
    await saveImportedPieces(fresh);
    setImported((current) => [...fresh, ...current]);
    return fresh.length;
  }
  return <WardrobeContext.Provider value={{ items, storageError, addPieces }}>{children}</WardrobeContext.Provider>;
}

export function useWardrobe() {
  const value = useContext(WardrobeContext);
  if (!value) throw new Error("WardrobeProvider is missing.");
  return value;
}