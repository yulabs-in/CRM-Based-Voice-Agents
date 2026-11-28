import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="dot-canvas min-h-screen">
      <header className="mx-auto max-w-6xl px-4 pt-5">
        <nav className="glass flex flex-wrap items-center justify-between gap-2 rounded-[20px] px-4 py-2.5">
          <Link to="/" aria-label="Home">
            <Logo />
          </Link>
          <div className="flex flex-wrap items-center gap-1">
            <Button variant="ghost" asChild>
              <Link to="/pricing">Pricing</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/docs">Docs</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/auth">Sign in</Link>
            </Button>
            <Button variant="hero" asChild>
              <Link to="/auth" search={{ mode: "signup" }}>
                Get started
              </Link>
            </Button>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-muted-foreground">
        Voice calls are powered by Sarvam AI. Prices in Indian rupees. Taxes extra where applicable.
      </footer>
    </div>
  );
}
