import type { WardrobeItem } from "./wardrobe";

function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("serie-wardrobe", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("pieces", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("This browser cannot save imported dresses."));
  });
}

export async function readImportedPieces(): Promise<WardrobeItem[]> {
  const db = await openStore();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("pieces").objectStore("pieces").getAll();
      request.onsuccess = () => resolve(request.result as WardrobeItem[]);
      request.onerror = () => reject(new Error("Saved dresses could not be opened."));
    });
  } finally { db.close(); }
}

export async function saveImportedPieces(pieces: WardrobeItem[]): Promise<void> {
  const db = await openStore();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("pieces", "readwrite");
      for (const piece of pieces) transaction.objectStore("pieces").put(piece);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(new Error("Browser storage is full; these dresses could not be saved."));
      transaction.onabort = () => reject(new Error("These dresses could not be saved in this browser."));
    });
  } finally { db.close(); }
}