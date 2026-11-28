import { useMemo, useState } from "react";
import { createFileRoute, Link, Outlet, useParams } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { SiteNav } from "@/components/app/PublicShell";
import { DOC_GROUPS, DOC_PAGES, docHeadings } from "@/lib/docs-content";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation — AI voice agents" },
      {
        name: "description",
        content:
          "Guides for building voice agents, writing prompts, choosing voices, running campaigns and paying.",
      },
    ],
  }),
  component: DocsLayout,
});

function DocsLayout() {
  const params = useParams({ strict: false }) as { slug?: string };
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return null;
    return DOC_PAGES.filter((page) =>
      `${page.title} ${page.description} ${docHeadings(page)
        .map((heading) => heading.text)
        .join(" ")}`
        .toLowerCase()
        .includes(needle),
    );
  }, [query]);

  const nav = (
    <nav aria-label="Documentation" className="space-y-5 text-sm">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search docs"
          aria-label="Search documentation"
          className="h-9 w-full rounded-lg border bg-background pl-8 pr-2 text-sm outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>
      {results ? (
        <div>
          <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {results.length} result{results.length === 1 ? "" : "s"}
          </p>
          {results.map((page) => (
            <Link
              key={page.slug}
              to="/docs/$slug"
              params={{ slug: page.slug }}
              onClick={() => setQuery("")}
              className="block rounded-md px-2 py-1.5 hover:bg-muted"
            >
              {page.title}
              <span className="block text-xs text-muted-foreground">{page.group}</span>
            </Link>
          ))}
        </div>
      ) : (
        DOC_GROUPS.map((group) => (
          <div key={group}>
            <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group}
            </p>
            <ul className="border-l">
              {DOC_PAGES.filter((page) => page.group === group).map((page) => {
                const active = params.slug === page.slug;
                return (
                  <li key={page.slug}>
                    <Link
                      to="/docs/$slug"
                      params={{ slug: page.slug }}
                      aria-current={active ? "page" : undefined}
                      className={`-ml-px block border-l py-1.5 pl-3 pr-2 ${
                        active
                          ? "border-primary font-medium text-primary"
                          : "border-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                      }`}
                    >
                      {page.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </nav>
  );

  return (
    <div className="dot-canvas min-h-screen">
      <header className="mx-auto max-w-7xl px-4 pt-5">
        <SiteNav />
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">
          <details className="rounded-xl border bg-card p-3 lg:hidden">
            <summary className="cursor-pointer text-sm font-medium">Browse documentation</summary>
            <div className="mt-3">{nav}</div>
          </details>
          <div className="hidden lg:block">{nav}</div>
        </aside>
        <Outlet />
      </div>
    </div>
  );
}
