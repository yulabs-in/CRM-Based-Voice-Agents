import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, MoreHorizontal, Plus, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { VoicePicker, VoicePlayButton } from "@/components/app/VoicePicker";
import { filterVoices, languageLabel, VOICES, VOICE_LANGUAGES } from "@/lib/voices";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/voices")({
  head: () =>
    pageHead(
      "Voices — Yulabs",
      "Explore and preview 250+ AI voices filtered by language, category, and gender.",
    ),
  component: VoicesPage,
});

const CATEGORIES = [
  "All",
  "Conversational",
  "Narration",
  "Characters",
  "Social Media",
  "Educational",
  "Advertisement",
];

const ORB_CLASSES = [
  "voice-orb-teal",
  "voice-orb-violet",
  "voice-orb-orange",
  "voice-orb-blue",
];

const COLLECTIONS = [
  { title: "Great voices for Yulabs v4", badge: "V4", orb: "voice-orb-orange" },
  { title: "Conversational Sales Voices", badge: "Calls", orb: "voice-orb-blue" },
  { title: "Multilingual Indian Studio", badge: "11 Languages", orb: "voice-orb-violet" },
];

function VoicesPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"explore" | "mine">("explore");
  const [category, setCategory] = useState("All");
  const [language, setLanguage] = useState("all");
  const [query, setQuery] = useState("");

  const trending = useMemo(
    () => filterVoices(VOICES, { language, query }).slice(0, 6),
    [language, query],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Voices"
        description={`${VOICES.length} AI voices across Classic and Flash packs. Preview any voice before using it.`}
      >
        <Button size="sm" asChild>
          <Link to="/agent-builder">
            <Plus className="size-3.5" /> Build an agent with a voice
          </Link>
        </Button>
      </PageHeader>

      {/* Explore / My Voices underlined tabs */}
      <div className="flex gap-6 border-b border-black/[0.08]">
        {(
          [
            ["explore", "Explore"],
            ["mine", "My Voices"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "border-b-2 pb-2.5 text-sm font-medium transition",
              tab === id ? "border-[#0a0a0a] text-[#0a0a0a]" : "border-transparent text-[#5c5c5c] hover:text-black",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "mine" ? (
        <div className="rounded-2xl border border-black/10 bg-[#ecece8] p-10 text-center">
          <Sparkles className="mx-auto size-6 text-[#5c5c5c]" />
          <h2 className="mt-3 text-base font-semibold text-[#0a0a0a]">Your saved &amp; agent voices</h2>
          <p className="mt-1 text-sm text-[#5c5c5c]">
            Create a custom voice agent or pick a voice from Explore to use in your Voice Agents and Campaigns.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setTab("explore")}>
              Browse Explore
            </Button>
            <Button size="sm" asChild>
              <Link to="/agent-builder">Create Voice Agent</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Search + category & language chips */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8a8a8a]" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search library voices..."
                  className="h-9 rounded-[10px] border-black/10 pl-9 text-sm"
                />
              </div>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Filter by language"
                className="h-9 rounded-[10px] border border-black/10 bg-white px-3 text-xs font-medium text-[#0a0a0a]"
              >
                <option value="all">All languages</option>
                {VOICE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition",
                    category === cat
                      ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                      : "border-black/10 bg-white text-[#5c5c5c] hover:border-black/25",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Trending voices 3x2 grid */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#0a0a0a]">Trending voices ›</h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {trending.map((voice, idx) => {
                const lang = language !== "all" ? language : voice.languages[0] ?? "en-IN";
                return (
                  <div
                    key={voice.id}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white p-3 transition hover:border-black/25"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={cn("relative size-11 shrink-0 rounded-xl", ORB_CLASSES[idx % ORB_CLASSES.length])}>
                        <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-[#0a0a0a] text-white">
                          <Check className="size-2.5" />
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#0a0a0a]">
                          {voice.speaker} — {voice.style}
                        </p>
                        <p className="text-xs text-[#5c5c5c]">
                          {category === "All" ? voice.gender : category}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5c5c5c]">
                          {languageLabel(lang)}{" "}
                          {voice.languages.length > 1 && (
                            <span className="ml-1 rounded bg-black/[0.05] px-1.5 py-0.5 text-[10px]">
                              +{voice.languages.length - 1}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <VoicePlayButton voice={voice} languageCode={lang} />
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={`Use ${voice.speaker} in Agent Builder`}
                        onClick={() => void navigate({ to: "/agent-builder" })}
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Handpicked for your use case */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#0a0a0a]">Handpicked for your use case</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {COLLECTIONS.map((col) => (
                <Link
                  key={col.title}
                  to="/agent-builder"
                  className="flex items-center justify-between rounded-2xl border border-black/10 bg-[#ecece8] p-4 transition hover:border-black/25"
                >
                  <div className="flex items-center gap-3">
                    <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl text-xs font-semibold text-white", col.orb)}>
                      {col.badge}
                    </span>
                    <span className="text-sm font-medium text-[#0a0a0a]">{col.title}</span>
                  </div>
                  <ArrowRight className="size-4 text-[#8a8a8a]" />
                </Link>
              ))}
            </div>
          </section>

          {/* Full catalog */}
          <section className="rounded-2xl border border-black/10 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-[#0a0a0a]">Full Voice Catalog</h2>
            <VoicePicker
              initialLanguage={language === "all" ? "hi-IN" : language}
              maxHeightClass="max-h-[60vh]"
              onSelect={() => void navigate({ to: "/agent-builder" })}
            />
          </section>
        </>
      )}
    </div>
  );
}
