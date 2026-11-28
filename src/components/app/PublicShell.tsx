import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";
import { useSignedIn } from "@/hooks/use-session";

/** Where "buy" buttons go: straight to Billing when signed in, otherwise sign up first and come back to Billing. */
export function useGoToBilling() {
  const navigate = useNavigate();
  const signedIn = useSignedIn();
  return (plan?: "starter" | "pro" | "business") => {
    if (signedIn) void navigate({ to: "/billing", search: plan ? { plan } : {} });
    else void navigate({ to: "/auth", search: { mode: "signup", redirect: "/billing" } });
  };
}

export function SiteNav() {
  const signedIn = useSignedIn();
  return (
    <nav
      className="glass flex flex-wrap items-center justify-between gap-2 rounded-[20px] px-4 py-2.5"
      aria-label="Main"
    >
      <Link to="/" aria-label="Home">
        <Logo />
      </Link>
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="ghost" asChild>
          <Link to="/pricing">Pricing</Link>
        </Button>
        <Button variant="ghost" asChild>
          <Link to="/docs/$slug" params={{ slug: "introduction" }}>
            Docs
          </Link>
        </Button>
        {signedIn ? (
          <>
            <Button variant="ghost" asChild>
              <Link to="/billing">Credits</Link>
            </Button>
            <Button variant="hero" asChild>
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" asChild>
              <Link to="/auth">Sign in</Link>
            </Button>
            <Button variant="hero" asChild>
              <Link to="/auth" search={{ mode: "signup" }}>
                Get started
              </Link>
            </Button>
          </>
        )}
      </div>
    </nav>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="dot-canvas min-h-screen">
      <header className="mx-auto max-w-6xl px-4 pt-5">
        <SiteNav />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-muted-foreground">
        Prices in Indian rupees. Taxes extra where applicable.
      </footer>
    </div>
  );
}
