import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Heart, Search, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteHeader } from "@/components/try-on/site-header";
import { ImportDresses } from "@/components/try-on/import-dresses";
import { useWardrobe } from "@/components/try-on/wardrobe-provider";
import { CATEGORIES, STUDIO_MODELS, type WardrobeCategory } from "@/lib/wardrobe";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SÉRIE — The Wardrobe" },
      {
        name: "description",
        content: "Explore a curated edit of dresses, eveningwear, and swimwear at SÉRIE.",
      },
      { property: "og:title", content: "SÉRIE — The Wardrobe" },
      {
        property: "og:description",
        content: "Explore a curated edit of dresses, eveningwear, and swimwear at SÉRIE.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WardrobePage,
});

function WardrobePage() {
  const { items } = useWardrobe();
  const [category, setCategory] = useState<"All pieces" | WardrobeCategory>("All pieces");
  const [search, setSearch] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory = category === "All pieces" || item.category === category;
      const matchesSearch =
        !query || `${item.name} ${item.note} ${item.category} ${item.color}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [category, search, items]);

  function toggleSaved(id: string) {
    setSavedIds((current) =>
      current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id],
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader currentPage="wardrobe" />
      <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <section className="flex flex-col justify-between gap-6 border-b border-border py-9 sm:flex-row sm:items-end sm:py-12">
          <div>
            <p className="text-xs font-semibold uppercase text-primary">The SÉRIE edit · {items.length} pieces</p>
            <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">The wardrobe</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
              Dresses for the daylight, the long table, and the last song.
            </p>
          </div>
          <div className="flex flex-wrap gap-2"><ImportDresses />
          <Button asChild variant="outline" className="w-fit">
            <Link to="/studio">
              <Sparkles aria-hidden="true" />
              Open the fitting room
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
          </div>
        </section>

        <section className="flex flex-col gap-5 border-b border-border py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Wardrobe categories">
            {CATEGORIES.map((value) => (
              <Button
                key={value}
                type="button"
                role="tab"
                aria-selected={category === value}
                variant={category === value ? "secondary" : "ghost"}
                size="sm"
                className="rounded-sm px-3"
                onClick={() => setCategory(value)}
              >
                {value}
              </Button>
            ))}
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              aria-label="Search the wardrobe"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search the edit"
              className="pl-9"
            />
          </label>
        </section>

        <section aria-label="Curated fashion collection" className="pt-7">
          <div className="mb-5 flex items-center justify-between text-sm">
            <p className="text-muted-foreground">
              {filteredItems.length} {filteredItems.length === 1 ? "piece" : "pieces"}
            </p>
            <p className="hidden text-muted-foreground sm:block">Studio capsule + 4 partner stores</p>
          </div>

          {filteredItems.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
              {filteredItems.map((item) => {
                const isSaved = savedIds.includes(item.id);
                return (
                  <article key={item.id} className="group min-w-0">
                    <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                      <span className="absolute left-3 top-3 bg-background/90 px-2 py-1 text-[10px] font-semibold uppercase text-foreground">
                        {item.category}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="secondary"
                        aria-label={isSaved ? `Remove ${item.name} from saved pieces` : `Save ${item.name}`}
                        aria-pressed={isSaved}
                        className="absolute right-3 top-3"
                        onClick={() => toggleSaved(item.id)}
                      >
                        <Heart aria-hidden="true" className={isSaved ? "fill-current" : ""} />
                      </Button>
                    </div>
                    <div className="flex items-start justify-between gap-2 pt-3">
                      <div className="min-w-0">
                        <h2 className="font-medium leading-5">{item.name}</h2>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          {item.note}
                          {item.price ? ` · ${item.price}` : ""}
                        </p>
                        {item.productUrl ? (
                          <a
                            href={item.productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-xs font-medium text-primary underline-offset-4 hover:underline"
                          >
                            Shop at {item.sourceName}
                          </a>
                        ) : null}
                      </div>
                      <Button asChild size="icon" variant="ghost" aria-label={`Try on ${item.name}`}>
                        <Link to="/studio" search={{ look: item.id }}>
                          <ArrowUpRight aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="border-y border-border py-16 text-center">
              <p className="font-serif text-2xl">No pieces in this edit</p>
              <p className="mt-2 text-sm text-muted-foreground">Try another search or category.</p>
            </div>
          )}
        </section>

        <section className="mt-16 flex flex-col justify-between gap-7 border-t border-border py-9 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase text-primary">The studio</p>
            <h2 className="mt-2 font-serif text-3xl">Four ways into the same look.</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex -space-x-2" aria-label="Four preset studio models">
              {STUDIO_MODELS.map((model) => (
                <img
                  key={model.id}
                  src={model.image}
                  alt=""
                  loading="lazy"
                  className="size-12 rounded-full border-2 border-background object-cover object-top"
                />
              ))}
            </div>
            <Button asChild variant="outline">
              <Link to="/studio">
                Meet the models
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
