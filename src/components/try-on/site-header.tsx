import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

type SiteHeaderProps = {
  currentPage: "wardrobe" | "studio";
};

export function SiteHeader({ currentPage }: SiteHeaderProps) {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 text-foreground"
          aria-label="Série wardrobe home"
        >
          <span className="flex size-8 items-center justify-center border border-primary font-serif text-lg text-primary">
            S
          </span>
          <span className="text-base font-semibold">SÉRIE</span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-8">
          <Link
            to="/"
            aria-current={currentPage === "wardrobe" ? "page" : undefined}
            className={`text-xs font-semibold uppercase transition-colors ${
              currentPage === "wardrobe"
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Wardrobe
          </Link>
          <Link
            to="/studio"
            aria-current={currentPage === "studio" ? "page" : undefined}
            className={`text-xs font-semibold uppercase transition-colors ${
              currentPage === "studio"
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            The studio
          </Link>
        </nav>

        <Button asChild size="sm" className="hidden sm:inline-flex">
          <Link to="/studio">
            <Sparkles aria-hidden="true" />
            Try on a look
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </header>
  );
}