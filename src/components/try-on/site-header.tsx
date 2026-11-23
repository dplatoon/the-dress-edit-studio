import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, LogOut, Sparkles, UserRound } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type SiteHeaderProps = {
  currentPage: "wardrobe" | "studio";
};

export function SiteHeader({ currentPage }: SiteHeaderProps) {
  const { user, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setSignOutError(false);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) {
        setSignOutError(true);
        return;
      }
      await navigate({ to: "/auth", replace: true });
    } catch {
      setSignOutError(true);
    } finally {
      setIsSigningOut(false);
    }
  }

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
        {isLoading ? (
          <Button type="button" size="icon" variant="ghost" disabled aria-label="Checking account">
            <UserRound aria-hidden="true" />
          </Button>
        ) : user ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isSigningOut}
            aria-label="Sign out"
            onClick={() => void handleSignOut()}
          >
            <LogOut aria-hidden="true" />
            <span className="hidden sm:inline">{isSigningOut ? "Signing out…" : "Sign out"}</span>
          </Button>
        ) : (
          <Button asChild size="sm" variant="outline" aria-label="Sign in">
            <Link to="/auth">
              <UserRound aria-hidden="true" />
              <span className="hidden sm:inline">Sign in</span>
            </Link>
          </Button>
        )}
      </div>
      {signOutError ? (
        <p role="alert" className="mx-auto max-w-7xl px-4 pb-2 text-right text-xs text-destructive sm:px-6 lg:px-8">
          Could not sign out. Please try again.
        </p>
      ) : null}
    </header>
  );
}