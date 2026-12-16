import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, ArrowRight, Info, Lightbulb } from "lucide-react";
import { TutorialPlayer } from "@/components/tutorials/TutorialPlayer";
import { TUTORIALS, TUTORIAL_IDS } from "@/components/tutorials/tutorials";
import { docHeadings, docNeighbours, findDoc, type DocBlock } from "@/lib/docs-content";

export const Route = createFileRoute("/docs/$slug")({
  loader: ({ params }) => {
    const page = findDoc(params.slug);
    if (!page) throw notFound();
    return { slug: page.slug };
  },
  head: ({ params }) => {
    const page = findDoc(params.slug);
    return {
      meta: [
        { title: `${page?.title ?? "Docs"} — Documentation` },
        { name: "description", content: page?.description ?? "Documentation" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="rounded-2xl border bg-card p-8 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">That documentation page does not exist.</p>
      <Link
        to="/docs/$slug"
        params={{ slug: "introduction" }}
        className="mt-4 inline-block underline"
      >
        Go to the introduction
      </Link>
    </div>
  ),
  component: DocPageView,
});

const NOTE_STYLE = {
  note: { icon: Info, box: "border-sky-500/30 bg-sky-500/5", label: "Note" },
  tip: { icon: Lightbulb, box: "border-emerald-500/30 bg-emerald-500/5", label: "Tip" },
  warning: { icon: AlertTriangle, box: "border-amber-500/40 bg-amber-500/10", label: "Warning" },
} as const;

function Block({ block }: { block: DocBlock }) {
  switch (block.t) {
    case "h2":
      return (
        <h2
          id={block.id}
          className="group mt-10 scroll-mt-24 border-b pb-2 text-2xl font-bold tracking-tight"
        >
          <a href={`#${block.id}`} className="hover:underline">
            {block.text}
          </a>
        </h2>
      );
    case "h3":
      return <h3 className="mt-6 text-lg font-semibold">{block.text}</h3>;
    case "p":
      return <p className="mt-4 leading-7 text-foreground/90">{block.text}</p>;
    case "ul":
    case "ol": {
      const List = block.t;
      return (
        <List
          className={`mt-4 space-y-2 pl-6 leading-7 ${block.t === "ul" ? "list-disc" : "list-decimal"}`}
        >
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </List>
      );
    }
    case "note": {
      const style = NOTE_STYLE[block.kind];
      const Icon = style.icon;
      return (
        <aside className={`mt-5 flex gap-3 rounded-xl border p-4 text-sm leading-6 ${style.box}`}>
          <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{block.title ?? style.label}</p>
            <div className="text-foreground/90">{block.text}</div>
          </div>
        </aside>
      );
    }
    case "code":
      return (
        <figure className="mt-5 overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100">
          <figcaption className="border-b border-white/10 px-4 py-1.5 text-xs uppercase tracking-wide text-zinc-400">
            {block.lang}
          </figcaption>
          <pre className="overflow-x-auto p-4 text-[13px] leading-6">
            <code>{block.code}</code>
          </pre>
        </figure>
      );
    case "table":
      return (
        <div className="mt-5 overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left">
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} className="px-4 py-2 font-semibold">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index} className="border-t align-top">
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-4 py-2">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "video":
      return <TutorialPlayer id={block.id} />;
    case "gallery":
      return (
        <div className="mt-2 space-y-10">
          {TUTORIAL_IDS.map((id) => (
            <section key={id} id={`tutorial-${id}`} className="scroll-mt-24">
              <TutorialPlayer id={id} />
              <p className="mt-3 text-sm leading-6 text-foreground/80">
                {TUTORIALS[id].summary}{" "}
                <Link to="/docs/$slug" params={{ slug: TUTORIALS[id].doc }} className="font-medium underline">
                  Read the guide
                </Link>
              </p>
            </section>
          ))}
        </div>
      );
    case "steps":
      return (
        <ol className="mt-6 space-y-5 border-l pl-6">
          {block.items.map((item, index) => (
            <li key={item.title} className="relative">
              <span className="absolute -left-[2.15rem] grid size-6 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <p className="font-semibold">{item.title}</p>
              <div className="mt-1 leading-7 text-foreground/90">{item.body}</div>
            </li>
          ))}
        </ol>
      );
  }
}

function DocPageView() {
  const { slug } = Route.useLoaderData();
  const page = findDoc(slug)!;
  const headings = docHeadings(page);
  const { prev, next } = docNeighbours(slug);
  const [active, setActive] = useState(headings[0]?.id ?? "");

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setActive(headings[0]?.id ?? "");
    if (!headings.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    headings.forEach((heading) => {
      const element = document.getElementById(heading.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  return (
    <div className="grid min-w-0 gap-10 xl:grid-cols-[minmax(0,1fr)_13rem]">
      <article className="min-w-0 max-w-3xl">
        <p className="text-sm text-muted-foreground">
          Docs <span aria-hidden="true">/</span> {page.group}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">{page.title}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{page.description}</p>
        <div className="mt-6">
          {/* Every article gets a video: use the one written for it, else the quickstart. */}
          {!page.blocks.some((b) => b.t === "video" || b.t === "gallery") && (
            <TutorialPlayer
              id={TUTORIAL_IDS.find((id) => TUTORIALS[id].doc === page.slug) ?? "quickstart"}
            />
          )}
          {page.blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </div>
        <nav aria-label="Previous and next" className="mt-14 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link
              to="/docs/$slug"
              params={{ slug: prev.slug }}
              className="rounded-xl border bg-card p-4 hover:border-primary"
            >
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <ArrowLeft className="size-3" aria-hidden="true" /> Previous
              </span>
              <span className="mt-1 block font-semibold">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              to="/docs/$slug"
              params={{ slug: next.slug }}
              className="rounded-xl border bg-card p-4 text-right hover:border-primary"
            >
              <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                Next <ArrowRight className="size-3" aria-hidden="true" />
              </span>
              <span className="mt-1 block font-semibold">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
      {headings.length > 0 && (
        <aside className="hidden xl:block">
          <nav aria-label="On this page" className="sticky top-6 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              On this page
            </p>
            <ul className="space-y-1.5 border-l">
              {headings.map((heading) => (
                <li key={heading.id}>
                  <a
                    href={`#${heading.id}`}
                    className={`-ml-px block border-l py-0.5 pl-3 ${
                      active === heading.id
                        ? "border-primary font-medium text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      )}
    </div>
  );
}
