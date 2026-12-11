import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/components/auth/auth-provider";
import { useWardrobe } from "./wardrobe-provider";
import { IMPORT_STORES, storeForUrl, toLovableCredits } from "@/lib/catalog-import";
import { importCatalogDresses } from "@/lib/catalog-import.functions";

export function ImportDresses() {
  const { user, isLoading } = useAuth();
  const { items, addPieces, storageError } = useWardrobe();
  const importDresses = useServerFn(importCatalogDresses);
  const [url, setUrl] = useState<string>(IMPORT_STORES[0]?.url ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<string>("");
  async function runImport() {
    if (busy || !user) return;
    setBusy(true); setError(""); setMessage(""); setUsage("");
    try {
      const result = await importDresses({ data: { url, existingUrls: items.flatMap((item) => item.productUrl ? [item.productUrl] : []) } });
      if (result.credits !== null) {
        const cost = toLovableCredits(result.credits);
        setUsage(`Usage: ${cost.standard.toFixed(3)} Lovable credits (${cost.business.toFixed(3)} on Business).`);
      } else setUsage("Firecrawl did not report usage for this request.");
      if (result.error) { setError(result.error); return; }
      const count = await addPieces(result.items);
      setMessage(`${count} new ${count === 1 ? "dress added" : "dresses added"} to your wardrobe.${result.skipped ? ` ${result.skipped} unavailable photos skipped.` : ""}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The import could not be completed."); }
    finally { setBusy(false); }
  }
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline"><Download aria-hidden="true" />Import dresses</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle className="font-serif text-2xl">Import dresses</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Up to 5 new dresses per import. Listings and photos are saved in this browser, not your account.</p>
        <p className="text-xs leading-5 text-muted-foreground">Firecrawl uses workspace Lovable credits: 4 per 1,000 Firecrawl credits, or 2 on Business. Reading a store with product extraction may use additional credits. Image generation is billed separately.</p>
        {user ? <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void runImport(); }}>
          <label className="block space-y-2 text-sm font-medium">Store
            <Select value={storeForUrl(url)?.host ?? ""} onValueChange={(host) => { const store = IMPORT_STORES.find((entry) => entry.host === host); if (store) setUrl(store.url); }} disabled={busy}>
              <SelectTrigger aria-label="Import store"><SelectValue placeholder="Choose a store" /></SelectTrigger>
              <SelectContent>{IMPORT_STORES.map((store) => <SelectItem key={store.host} value={store.host}>{store.name}</SelectItem>)}</SelectContent>
            </Select>
          </label>
          <label className="block space-y-2 text-sm font-medium">Collection or product URL
            <Input type="url" required aria-label="Collection or product URL" value={url} onChange={(event) => setUrl(event.currentTarget.value)} disabled={busy} />
          </label>
          <Button type="submit" disabled={busy || !storeForUrl(url) || Boolean(storageError)} className="w-full">
            {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}{busy ? "Importing dresses…" : "Import from store"}
          </Button>
        </form> : <Button asChild disabled={isLoading}><Link to="/auth">Sign in to import dresses</Link></Button>}
        {(error || storageError) ? <p role="alert" className="break-words text-sm text-destructive">{error || storageError}</p> : null}
        {message ? <p role="status" className="text-sm">{message}</p> : null}
        {usage ? <p className="text-xs text-muted-foreground">{usage}</p> : null}
      </DialogContent>
    </Dialog>
  );
}