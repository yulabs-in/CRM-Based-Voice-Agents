import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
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

/** Non-closable top announcement strip matching the marketing homepage header hierarchy. */
export function PromoBar() {
  return (
    <div className="border-b border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8]">
      <div className="mx-auto flex max-w-[1300px] items-center justify-center gap-3 px-4 py-2 text-xs text-[#26251e] md:px-6">
        <span className="inline-flex h-5 items-center rounded-md bg-gradient-to-br from-[#c0542c] via-[#d98456] to-[#63786a] px-1.5 font-mono text-[10px] font-semibold tracking-tight text-white">
          v4
        </span>
        <span className="truncate font-medium">
          Meet Yulabs Voice CRM — multilingual AI calling paired with instant pipeline sync.
        </span>
        <a
          href="#demo-video"
          className="shrink-0 rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] px-3 py-1 text-[11px] font-medium text-[#0a0a0a] transition hover:bg-white"
        >
          Discover
        </a>
      </div>
    </div>
  );
}

export function SiteNav() {
  const signedIn = useSignedIn();
  return (
    <header className="sticky top-0 z-30 border-b border-[color-mix(in_srgb,#0a0a0a_8%,#f7f7f4)] bg-[#f7f7f4]/90 backdrop-blur-md">
      <nav
        className="mx-auto flex h-14 max-w-[1300px] items-center justify-between gap-4 px-4 md:px-6"
        aria-label="Main"
      >
        <Link to="/" aria-label="Home" className="shrink-0">
          <Logo />
        </Link>

        <div className="hidden items-center gap-6 text-[14px] font-medium text-[#5c5c5c] md:flex">
          <Link to={signedIn ? "/voices" : "/auth"} className="transition hover:text-[#0a0a0a]">
            Voices
          </Link>
          <Link to={signedIn ? "/agent-builder" : "/auth"} className="transition hover:text-[#0a0a0a]">
            Agent Builder
          </Link>
          <Link to={signedIn ? "/voice-agents" : "/auth"} className="transition hover:text-[#0a0a0a]">
            Agents
          </Link>
          <Link to={signedIn ? "/call-campaigns" : "/auth"} className="transition hover:text-[#0a0a0a]">
            Campaigns
          </Link>
          <Link
            to="/docs/$slug"
            params={{ slug: "introduction" }}
            className="transition hover:text-[#0a0a0a]"
          >
            Resources
          </Link>
          <Link
            to="/docs/$slug"
            params={{ slug: "tutorials" }}
            className="transition hover:text-[#0a0a0a]"
          >
            Tutorials
          </Link>
          <Link to="/pricing" className="transition hover:text-[#0a0a0a]">
            Pricing
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/pricing"
            className="px-2 text-[13px] font-medium text-[#5c5c5c] hover:text-[#0a0a0a] md:hidden"
          >
            Pricing
          </Link>
          {signedIn ? (
            <>
              <Button variant="secondary" size="sm" className="rounded-full" asChild>
                <Link to="/billing">Credits</Link>
              </Button>
              <Button size="sm" className="rounded-full px-4" asChild>
                <Link to="/dashboard">Dashboard</Link>
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="px-2.5 text-[14px] font-medium text-[#0a0a0a] transition hover:text-[#5c5c5c]"
              >
                Sign in
              </Link>
              <Button variant="secondary" size="sm" className="hidden rounded-full px-3.5 sm:inline-flex" asChild>
                <Link to="/pricing">Contact sales</Link>
              </Button>
              <Button size="sm" className="rounded-full px-4" asChild>
                <Link to="/auth" search={{ mode: "signup" }}>
                  Get started
                </Link>
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  const signedIn = useSignedIn();
  return (
    <footer className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4]">
      <div className="mx-auto max-w-[1300px] px-4 py-14 md:px-6">
        <div className="flex flex-col justify-between gap-6 border-b border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] pb-12 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-3xl font-medium tracking-tight text-[#0a0a0a]">
              Try Yulabs Voice CRM now
            </p>
            <p className="mt-1.5 text-sm text-[#5c5c5c]">
              Prepaid credits in Indian rupees. Start calling in minutes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" size="lg" className="rounded-full" asChild>
              <Link to="/pricing">Contact sales</Link>
            </Button>
            <Button size="lg" className="rounded-full" asChild>
              <Link
                to={signedIn ? "/dashboard" : "/auth"}
                search={signedIn ? undefined : { mode: "signup" }}
              >
                {signedIn ? "Open workspace" : "Create workspace"} <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-8 pt-10 text-sm sm:grid-cols-2 md:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-3 text-xs leading-relaxed text-[#5c5c5c]">
              Voice-native CRM with multilingual AI agents, curated voices, and automated pipeline sync.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#8a8a8a]">Product</p>
            <ul className="space-y-1.5 text-[#26251e]">
              <li><Link to="/pricing" className="hover:underline">Pricing</Link></li>
              <li><Link to={signedIn ? "/voices" : "/auth"} className="hover:underline">Voice Library</Link></li>
              <li><Link to={signedIn ? "/agent-builder" : "/auth"} className="hover:underline">Agent Builder</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#8a8a8a]">Agents &amp; CRM</p>
            <ul className="space-y-1.5 text-[#26251e]">
              <li><Link to={signedIn ? "/voice-agents" : "/auth"} className="hover:underline">Voice Agents</Link></li>
              <li><Link to={signedIn ? "/call-campaigns" : "/auth"} className="hover:underline">Call Campaigns</Link></li>
              <li><Link to={signedIn ? "/pipeline" : "/auth"} className="hover:underline">Sales Pipeline</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#8a8a8a]">Resources</p>
            <ul className="space-y-1.5 text-[#26251e]">
              <li><Link to="/docs/$slug" params={{ slug: "introduction" }} className="hover:underline">Documentation</Link></li>
              <li><Link to="/docs/$slug" params={{ slug: "tutorials" }} className="hover:underline">Video tutorials</Link></li>
              <li><Link to="/docs/$slug" params={{ slug: "api" }} className="hover:underline">REST API</Link></li>
              <li><Link to="/docs/$slug" params={{ slug: "mcp" }} className="hover:underline">MCP Server</Link></li>
            </ul>
          </div>
        </div>

        <p className="mt-10 text-xs text-[#8a8a8a]">
          Prices in Indian rupees. Taxes extra where applicable.
        </p>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="marketing-canvas min-h-screen">
      <SiteNav />
      <main className="mx-auto max-w-[1300px] px-4 py-10 md:px-6">{children}</main>
      <PublicFooter />
    </div>
  );
}
