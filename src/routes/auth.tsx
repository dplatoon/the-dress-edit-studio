import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, UserRound } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or create an account — SÉRIE" },
      {
        name: "description",
        content: "Sign in or create a SÉRIE account to enter the virtual fitting room.",
      },
      { property: "og:title", content: "Sign in or create an account — SÉRIE" },
      {
        property: "og:description",
        content: "Sign in or create a SÉRIE account to enter the virtual fitting room.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type AuthMode = "sign-in" | "sign-up";
type SocialProvider = "google" | "lovable";

function AuthPage() {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);

  const isSignUp = mode === "sign-up";

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setConfirmationMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setConfirmationMessage(null);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (data.session) {
          await navigate({ to: "/", replace: true });
          return;
        }

        setConfirmationMessage("Check your email for a confirmation link before signing in.");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setErrorMessage("That email and password didn't match. Please try again.");
        return;
      }

      await navigate({ to: "/", replace: true });
    } catch {
      setErrorMessage("We couldn't complete that request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSocialSignIn(provider: SocialProvider) {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setConfirmationMessage(null);

    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });

      if (result.error) {
        setErrorMessage(result.error.message || "We couldn't start sign-in. Please try again.");
        setIsSubmitting(false);
        return;
      }

      if (result.redirected) return;
      await navigate({ to: "/", replace: true });
    } catch {
      setErrorMessage("We couldn't start sign-in. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex min-h-16 items-center justify-between border-b border-border px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-foreground" aria-label="SÉRIE home">
          <span className="flex size-8 items-center justify-center border border-primary font-serif text-lg text-primary">
            S
          </span>
          <span className="text-base font-semibold">SÉRIE</span>
        </Link>
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            <span className="hidden sm:inline">Back to the wardrobe</span>
            <span className="sm:hidden">Wardrobe</span>
          </Link>
        </Button>
      </header>

      <main className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-7xl lg:grid-cols-[1fr_0.95fr]">
        <section className="relative hidden min-h-[calc(100svh-4rem)] bg-muted lg:block" aria-label="SÉRIE studio">
          <img
            src="/try-on/models/amara.jpg"
            alt="Studio model from the SÉRIE collection"
            className="absolute inset-0 size-full object-cover object-top"
          />
          <div className="absolute inset-x-0 bottom-0 border-t border-border bg-background/90 px-8 py-7">
            <p className="text-xs font-semibold uppercase text-primary">SÉRIE · The studio</p>
            <p className="mt-2 font-serif text-3xl">Find the look that feels like you.</p>
          </div>
        </section>

        <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            {user && !isLoading ? (
              <div className="space-y-5">
                <p className="text-xs font-semibold uppercase text-primary">Your account</p>
                <h1 className="font-serif text-4xl leading-tight">You’re signed in.</h1>
                <p className="text-sm leading-6 text-muted-foreground">
                  Head back to the wardrobe and continue your edit.
                </p>
                <Button asChild>
                  <Link to="/">
                    Open the wardrobe
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ) : (
              <>
                <p className="text-xs font-semibold uppercase text-primary">The SÉRIE edit</p>
                <h1 className="mt-3 font-serif text-4xl leading-tight">
                  {isSignUp ? "Create your account" : "Welcome back"}
                </h1>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {isSignUp
                    ? "A considered wardrobe, ready when you are."
                    : "Sign in to return to your fitting room."}
                </p>

                <div className="mt-7 flex border-b border-border" role="tablist" aria-label="Account access">
                  <Button
                    type="button"
                    role="tab"
                    aria-selected={!isSignUp}
                    variant="ghost"
                    className={`rounded-none border-b-2 px-4 ${!isSignUp ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
                    onClick={() => changeMode("sign-in")}
                  >
                    Sign in
                  </Button>
                  <Button
                    type="button"
                    role="tab"
                    aria-selected={isSignUp}
                    variant="ghost"
                    className={`rounded-none border-b-2 px-4 ${isSignUp ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
                    onClick={() => changeMode("sign-up")}
                  >
                    Create account
                  </Button>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="account-email" className="text-sm font-medium">Email</label>
                    <Input
                      id="account-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.currentTarget.value)}
                      placeholder="you@example.com"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="account-password" className="text-sm font-medium">Password</label>
                    <Input
                      id="account-password"
                      type="password"
                      autoComplete={isSignUp ? "new-password" : "current-password"}
                      required
                      value={password}
                      onChange={(event) => setPassword(event.currentTarget.value)}
                      placeholder="Enter your password"
                      disabled={isSubmitting}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
                  </Button>
                </form>

                {errorMessage ? (
                  <p role="alert" className="mt-4 text-sm text-destructive">{errorMessage}</p>
                ) : null}
                {confirmationMessage ? (
                  <p role="status" className="mt-4 text-sm text-muted-foreground">{confirmationMessage}</p>
                ) : null}

                <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  <span>or continue with</span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full justify-center gap-2.5"
                    disabled={isSubmitting}
                    onClick={() => void handleSocialSignIn("google")}
                  >
                    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
                      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                    </svg>
                    Continue with Google
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full justify-center gap-2.5"
                    disabled={isSubmitting}
                    onClick={() => void handleSocialSignIn("lovable")}
                  >
                    <LovableMark className="size-[18px]" />
                    Continue with Lovable
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}