import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  AudioLines,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  FileSpreadsheet,
  FileText,
  GitBranch,
  Globe,
  IndianRupee,
  Languages,
  Layers,
  Mic,
  Pause,
  PhoneCall,
  Play,
  ShieldCheck,
  Terminal,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LaptopDemoPlayer } from "@/components/app/LaptopDemoPlayer";
import { PromoBar, PublicFooter, SiteNav } from "@/components/app/PublicShell";
import { useSignedIn } from "@/hooks/use-session";
import { languageLabel, PREVIEW_TEXT, VOICES } from "@/lib/voices";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Yulabs — Voice-native CRM with AI calling agents" },
      {
        name: "description",
        content:
          "Voice-based CRM with autonomous AI calling agents, multilingual voices, and live pipeline capture.",
      },
      { property: "og:title", content: "Yulabs — Voice-native CRM with AI calling agents" },
      {
        property: "og:description",
        content:
          "Voice-based CRM with autonomous AI calling agents, multilingual voices, and live pipeline capture.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const HERO_MODES = [
  {
    id: "studio",
    label: "Voice Studio",
    blurb: "Test multilingual voices and tune speaking tone before launching any outreach list.",
  },
  {
    id: "agents",
    label: "Voice Agents",
    blurb: "Run outbound & follow-up calls that capture structured CRM answers in real time.",
  },
  {
    id: "api",
    label: "Yulabs API",
    blurb: "Trigger calls, stream campaign cohorts, and sync transcripts back to your stack.",
  },
] as const;

const ORB_GRADIENTS = [
  "voice-orb-orange",
  "voice-orb-violet",
  "voice-orb-teal",
  "voice-orb-blue",
] as const;

const ORB_ROLES = [
  "Lead Qualification",
  "Appointment Follow-up",
  "Customer Support",
  "Renewal Outreach",
] as const;

const CAPABILITY_TILES = [
  { icon: AudioLines, name: "Sarvam Bulbul", meta: "Voice synthesis" },
  { icon: Database, name: "Supabase RLS", meta: "Tenant isolation" },
  { icon: Languages, name: "11 Languages", meta: "Hindi · Tamil · Telugu +" },
  { icon: PhoneCall, name: "Voice Agents", meta: "Outbound & support" },
  { icon: FileSpreadsheet, name: "CSV / XLSX", meta: "Cohort imports" },
  { icon: Terminal, name: "REST API", meta: "Triggers & webhooks" },
  { icon: Workflow, name: "MCP Server", meta: "Agent tool access" },
  { icon: IndianRupee, name: "Prepaid INR", meta: "Razorpay credits" },
  { icon: ShieldCheck, name: "DNC Registry", meta: "Consent verified" },
  { icon: GitBranch, name: "Pipeline Sync", meta: "Stage automation" },
  { icon: Globe, name: "Live Transcripts", meta: "Answer capture" },
  { icon: Mic, name: "Agent Builder", meta: "Chat script editor" },
] as const;

const STUDIO_FEATURES = [
  {
    icon: AudioLines,
    title: "Curated Voices",
    body: "Browse multilingual Indian & English voices with accent filters and instant browser playback.",
  },
  {
    icon: Bot,
    title: "Agent Builder",
    body: "Draft conversational prompts, define customer variables, and iterate scripts in one place.",
  },
  {
    icon: PhoneCall,
    title: "Call Campaigns",
    body: "Upload CSV or Excel contact lists, map columns cleanly, and launch cohort calls cleanly.",
  },
  {
    icon: FileText,
    title: "Structured Answers",
    body: "Turn every completed call into clean CRM outcomes, sentiment summaries, and transcripts.",
  },
];

const AGENT_PILLARS = [
  {
    title: "Script & Prompt Testing",
    body: "Preview voice pacing and verify variable extraction before dialing a full contact cohort.",
  },
  {
    title: "Consent & Call Guardrails",
    body: "Require explicit consent confirmation and enforce one active call per number at a time.",
  },
  {
    title: "Pipeline Workflows",
    body: "Automatically advance qualified leads and log structured notes into your sales pipeline.",
  },
];

const API_ROWS = [
  {
    title: "Outbound Calls API",
    body: "Launch single consent-verified calls with dynamic customer context and agent variables from your backend.",
    docsSlug: "api",
    code: `curl -X POST https://api.yulabs.app/v1/calls \\
  -H "Authorization: Bearer $YULABS_API_KEY" \\
  -d '{
    "to": "+919876543210",
    "agent_id": "agent_sales_v4",
    "consent_confirmed": true
  }'`,
  },
  {
    title: "Campaigns & Cohort API",
    body: "Stream contact lists in structured cohorts with per-target identifiers so every call maps back to its CRM row.",
    docsSlug: "introduction",
    code: `const campaign = await yulabs.campaigns.launch({
  projectId: "proj_q4_renewals",
  voiceId: "anushka-hi",
  maxConcurrency: 10,
  webhookUrl: "https://yourapp.com/hooks/yulabs"
});`,
  },
  {
    title: "Webhooks & Transcripts",
    body: "Receive signed per-campaign completion payloads with recordings, transcripts, and final agent variables.",
    docsSlug: "mcp",
    code: `{
  "event": "call.completed",
  "user_identifier": "target_84a1f",
  "outcome": "qualified",
  "final_agent_variables": {
    "preferred_slot": "Thursday 11:00 AM"
  }
}`,
  },
] as const;

const MILESTONES = [
  {
    version: "v1 · Core CRM",
    date: "Phase 01",
    summary: "Workspace isolation, contact imports, and pipeline stages built on Supabase RLS.",
  },
  {
    version: "v2 · Voice Studio",
    date: "Phase 02",
    summary: "Multilingual voice catalog with regional Indian languages and quick browser previews.",
  },
  {
    version: "v3 · Campaigns",
    date: "Phase 03",
    summary: "Batch CSV/XLSX cohort calling with consent enforcement and per-call webhook verification.",
  },
  {
    version: "v4 · Voice Agents",
    date: "Current",
    summary: "Conversational Agent Builder with structured answer capture and instant CRM sync.",
  },
] as const;

const SAFETY_CARDS = [
  {
    title: "Explicit consent confirmation",
    body: "Every outbound call path verifies user consent before dialing, preventing unapproved automated outreach.",
    shape: "circle",
  },
  {
    title: "Single-call & DNC safeguards",
    body: "Only one active call per phone number at a time, with clear campaign controls and status tracking.",
    shape: "polygon",
  },
  {
    title: "Workspace-scoped isolation",
    body: "Every tenant table enforces organization-level row security and isolated private recording storage.",
    shape: "spiral",
  },
] as const;

const IMPACT_STORIES = [
  {
    id: "studio",
    tag: "Voice Studio",
    title: "[Partner Story 1] Multilingual outreach setup across regional teams",
    placeholder: "[Insert verified outcome or customer metric]",
    gradient: "from-[#c0542c] via-[#d98456] to-[#3f2a1d]",
  },
  {
    id: "agents",
    tag: "Voice Agents",
    title: "[Partner Story 2] Automated inbound & outbound lead qualification into CRM",
    placeholder: "[Insert verified conversion / latency stat]",
    gradient: "from-[#2d4a46] via-[#4a6b65] to-[#192624]",
  },
  {
    id: "agents",
    tag: "Campaigns",
    title: "[Partner Story 3] Structured appointment scheduling with live webhook sync",
    placeholder: "[Insert verified deployment quote]",
    gradient: "from-[#433b5c] via-[#6e648f] to-[#1e1a2b]",
  },
] as const;

const UPDATES = [
  {
    tag: "Platform",
    title: "Introducing Yulabs Voice CRM: voice agents connected directly to your pipeline",
    gradient: "from-[#1d3b5c] via-[#9c5a6c] to-[#7c3d6b]",
    slug: "introduction",
  },
  {
    tag: "Developer Docs",
    title: "Streaming campaign cohorts and extracting structured agent variables via webhooks",
    gradient: "from-[#354c38] via-[#697848] to-[#2e5245]",
    slug: "api",
  },
  {
    tag: "Workflows",
    title: "Connecting Yulabs CRM to MCP tools and external automations",
    gradient: "from-[#2c2a27] via-[#6e6253] to-[#b07b4f]",
    slug: "mcp",
  },
] as const;

function Landing() {
  const signedIn = useSignedIn();
  const [heroMode, setHeroMode] = useState<(typeof HERO_MODES)[number]["id"]>("studio");
  const [orbIndex, setOrbIndex] = useState(1);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [impactFilter, setImpactFilter] = useState<"studio" | "agents">("studio");
  const [milestoneIdx, setMilestoneIdx] = useState(3);
  const [copiedApi, setCopiedApi] = useState<string | null>(null);

  const featuredVoices = VOICES.slice(0, 4);
  const activeVoice = featuredVoices[orbIndex % featuredVoices.length] ?? featuredVoices[0];
  const voicePrimaryLang = (v: (typeof featuredVoices)[number]) => v.languages[0] ?? "en-IN";

  function playSample(id: string, text: string, lang: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang.startsWith("hi") ? "hi-IN" : "en-IN";
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utter);
  }

  function copySnippet(key: string, text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedApi(key);
    window.setTimeout(() => setCopiedApi((prev) => (prev === key ? null : prev)), 1600);
  }

  const workspaceRoute = (path: "/voices" | "/agent-builder" | "/voice-agents" | "/call-campaigns" | "/pipeline") =>
    signedIn ? path : "/auth";

  const visibleStories = IMPACT_STORIES.filter(
    (s) => impactFilter === "studio" || s.id === "agents",
  );

  return (
    <div className="marketing-canvas min-h-screen text-[#0a0a0a]">
      <PromoBar />
      <SiteNav />

      <main className="mx-auto max-w-[1300px] px-4 md:px-6">
        {/* s0: Split Hero + 3-Tab Voice Orb Carousel */}
        <section className="pt-10 pb-12 md:pt-14 md:pb-16">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <h1 className="font-display max-w-xl text-4xl font-medium tracking-[-0.025em] leading-[1.08] text-[#0a0a0a] sm:text-5xl">
                Bringing voice CRM to life
              </h1>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button size="lg" className="rounded-full px-6" asChild>
                  <Link
                    to={signedIn ? "/dashboard" : "/auth"}
                    search={signedIn ? undefined : { mode: "signup" }}
                  >
                    {signedIn ? "Open workspace" : "Sign up"}
                  </Link>
                </Button>
                <Button variant="secondary" size="lg" className="rounded-full px-6" asChild>
                  <Link to="/pricing">Contact sales</Link>
                </Button>
              </div>
            </div>

            <div className="lg:pb-1">
              <p className="max-w-md text-[15px] leading-relaxed text-[#5c5c5c]">
                Yulabs pairs <span className="font-medium text-[#0a0a0a]">Voice Studio</span> and{" "}
                <span className="font-medium text-[#0a0a0a]">Voice Agents</span> inside one CRM — helping teams test multilingual voices, launch consent-verified campaigns, and capture structured call outcomes automatically.
              </p>
            </div>
          </div>

          {/* Framed Showcase Card matching s0 */}
          <div className="mt-10 rounded-3xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-4 sm:p-6 md:p-8">
            <div className="flex flex-col items-center gap-3">
              <div className="inline-flex rounded-full border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] p-1">
                {HERO_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setHeroMode(m.id)}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-xs font-medium transition",
                      heroMode === m.id
                        ? "bg-[#0a0a0a] text-white"
                        : "text-[#5c5c5c] hover:text-[#0a0a0a]",
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-center text-xs text-[#5c5c5c]">
                {HERO_MODES.find((m) => m.id === heroMode)?.blurb}
              </p>
            </div>

            {/* Blurred-gradient Voice Orb Carousel */}
            <div className="relative mt-8 flex items-center justify-center gap-4 overflow-hidden py-4 md:gap-7">
              <button
                type="button"
                aria-label="Previous voice"
                onClick={() => setOrbIndex((i) => (i - 1 + featuredVoices.length) % featuredVoices.length)}
                className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] text-[#0a0a0a] shadow-sm transition hover:bg-white"
              >
                <ChevronLeft className="size-4" />
              </button>

              <div className="grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
                {[-1, 0, 1].map((offset) => {
                  const idx = (orbIndex + offset + featuredVoices.length) % featuredVoices.length;
                  const voice = featuredVoices[idx];
                  const isCenter = offset === 0;
                  const isPlaying = speakingId === `orb-${voice.id}`;
                  return (
                    <div
                      key={`${voice.id}-${offset}`}
                      onClick={() => setOrbIndex(idx)}
                      className={cn(
                        "flex cursor-pointer flex-col items-center justify-between rounded-2xl border p-5 transition",
                        isCenter
                          ? "border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] bg-[#f7f7f4] shadow-soft"
                          : "hidden border-transparent bg-[#f7f7f4]/55 opacity-75 hover:opacity-100 sm:flex",
                      )}
                    >
                      <div className="flex w-full items-center justify-between text-[11px] font-medium text-[#5c5c5c]">
                        <span>{ORB_ROLES[idx % ORB_ROLES.length]}</span>
                        <span className="font-mono text-[10px] text-[#8a8a8a]">
                          {languageLabel(voicePrimaryLang(voice))}
                        </span>
                      </div>

                      <div className="relative my-6 flex items-center justify-center">
                        <div
                          className={cn(
                            "flex items-center justify-center rounded-full shadow-lg transition-transform duration-300",
                            ORB_GRADIENTS[idx % ORB_GRADIENTS.length],
                            isCenter ? "size-32 sm:size-36" : "size-24",
                            isPlaying && "scale-105",
                          )}
                        >
                          {isCenter ? (
                            <button
                              type="button"
                              aria-label={isPlaying ? "Pause voice preview" : "Play voice preview"}
                              onClick={(e) => {
                                e.stopPropagation();
                                const lang = voicePrimaryLang(voice);
                                playSample(
                                  `orb-${voice.id}`,
                                  PREVIEW_TEXT[lang] ?? PREVIEW_TEXT["en-IN"],
                                  lang,
                                );
                              }}
                              className="flex size-12 items-center justify-center rounded-full bg-[#0a0a0a]/85 text-white backdrop-blur-sm transition hover:bg-[#0a0a0a]"
                            >
                              {isPlaying ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <div className="text-center">
                        <p className="text-sm font-medium text-[#0a0a0a]">{voice.speaker}</p>
                        <p className="mt-0.5 text-xs text-[#5c5c5c]">{voice.style}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Next voice"
                onClick={() => setOrbIndex((i) => (i + 1) % featuredVoices.length)}
                className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] text-[#0a0a0a] shadow-sm transition hover:bg-white"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            {/* Bottom Tool Shortcut Bar (real routes only) */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] pt-5">
              {[
                { label: "Voices", icon: AudioLines, to: workspaceRoute("/voices") },
                { label: "Agent Builder", icon: Mic, to: workspaceRoute("/agent-builder") },
                { label: "Voice Agents", icon: Bot, to: workspaceRoute("/voice-agents") },
                { label: "Call Campaigns", icon: PhoneCall, to: workspaceRoute("/call-campaigns") },
                { label: "Pipeline", icon: Workflow, to: workspaceRoute("/pipeline") },
                { label: "API Docs", icon: Terminal, to: "/docs/api" as const },
              ].map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] px-3.5 py-1.5 text-xs font-medium text-[#26251e] transition hover:bg-white hover:text-[#0a0a0a]"
                >
                  <item.icon className="size-3.5 text-[#5c5c5c]" />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Full-width Scroll-Driven Laptop Demo Video */}
          <div id="demo-video" className="mt-12 w-full">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#8a8a8a]">
                  Product walkthrough
                </p>
                <h2 className="font-display mt-0.5 text-2xl font-medium tracking-tight text-[#0a0a0a]">
                  See Yulabs in action
                </h2>
              </div>
              <Link to="/pricing" className="text-xs font-medium text-[#26251e] hover:underline">
                Explore pricing &amp; prepaid credits →
              </Link>
            </div>
            <LaptopDemoPlayer
              src="/demo-16x9%20(1).mp4"
              ariaLabel="Yulabs CRM product demo video"
            />
          </div>
        </section>

        {/* s1: Core Voice Stack & Capabilities Grid */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-14">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-sm font-medium text-[#26251e]">
              Built for fast-moving sales, support, and operations teams
            </h2>
            <Button variant="secondary" size="sm" className="rounded-full" asChild>
              <Link to="/pricing">View plans &amp; pricing</Link>
            </Button>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] sm:grid-cols-3 md:grid-cols-6">
            {CAPABILITY_TILES.map((tile) => (
              <div
                key={tile.name}
                className="flex h-20 flex-col items-center justify-center gap-1 bg-[#f7f7f4] px-3 text-center transition-colors hover:bg-[#ecece8]"
              >
                <div className="flex items-center gap-1.5 text-xs font-medium tracking-tight text-[#0a0a0a]">
                  <tile.icon className="size-3.5 text-[#5c5c5c]" />
                  <span>{tile.name}</span>
                </div>
                <span className="font-mono text-[10px] text-[#8a8a8a]">{tile.meta}</span>
              </div>
            ))}
          </div>
        </section>

        {/* s2: Two platforms built on the same foundation */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="grid gap-6 lg:grid-cols-2">
            <h2 className="font-display max-w-md text-3xl font-medium tracking-tight text-[#0a0a0a] sm:text-4xl">
              Two workflows built on one voice CRM foundation
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-[#0a0a0a]">Yulabs Voice Studio</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5c5c5c]">
                  Pick natural multilingual voices, craft call scripts, and test variable extraction before going live.
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#0a0a0a]">Yulabs Voice Agents</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5c5c5c]">
                  Dial imported lead cohorts with consent checks and sync recordings, transcripts, and answers straight to deals.
                </p>
              </div>
            </div>
          </div>

          <div className="relative mt-10 overflow-hidden rounded-3xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-6 md:p-10">
            <div className="cursor-landscape pointer-events-none absolute inset-x-0 bottom-0 h-28 opacity-40" />
            <div className="relative grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] p-5 shadow-soft">
                <div className="flex items-center justify-between border-b border-[color-mix(in_srgb,#0a0a0a_8%,#f7f7f4)] pb-3 text-xs">
                  <span className="font-mono font-medium text-[#0a0a0a]">agent-builder · v4</span>
                  <span className="rounded-full bg-[#ecece8] px-2.5 py-0.5 text-[11px] text-[#5c5c5c]">
                    {activeVoice.speaker}
                  </span>
                </div>
                <div className="mt-4 space-y-2.5 text-xs">
                  <p className="font-medium text-[#0a0a0a]">Prompt instructions</p>
                  <div className="rounded-xl bg-[#ecece8] p-3 font-mono text-[11px] leading-relaxed text-[#26251e]">
                    Greet the contact warmly, confirm consent to speak, verify preferred callback time, and save interest_level to CRM.
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["consent_confirmed", "preferred_slot", "budget_range"].map((v) => (
                      <span
                        key={v}
                        className="rounded-md border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5c5c5c]"
                      >
                        {`{{${v}}}`}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#0a0a0a] p-5 text-[#f7f7f4] shadow-soft">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs">
                  <span className="font-mono text-white/90">crm-sync · live queue</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white/75">
                    Sample view
                  </span>
                </div>
                <div className="mt-4 space-y-2.5 text-xs">
                  {[
                    { name: "Priya Nair", detail: "Consent verified · Slot saved" },
                    { name: "Vikram Reddy", detail: "Follow-up queued · Hindi / EN" },
                    { name: "Ananya Deshmukh", detail: "Pipeline stage → Qualified" },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
                    >
                      <span className="font-medium text-white">{row.name}</span>
                      <span className="font-mono text-[11px] text-white/65">{row.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* s3: Create, test, and localize */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
            <div>
              <p className="text-xs font-medium text-[#8a8a8a]">Voice Studio</p>
              <h2 className="font-display mt-1.5 text-3xl font-medium tracking-tight text-[#0a0a0a] sm:text-4xl">
                Create, test, and localize in one voice CRM
              </h2>
              <div className="mt-4">
                <Button className="rounded-full" asChild>
                  <Link to={workspaceRoute("/voices")}>Learn more</Link>
                </Button>
              </div>
            </div>
            <p className="text-[15px] leading-relaxed text-[#5c5c5c]">
              Audition voices across regional Indian and English accents, draft agent prompts in seconds, and test pacing directly in the browser before dialing your contact lists.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <div className="relative flex min-h-[270px] flex-col justify-between overflow-hidden rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-gradient-to-br from-[#c0542c]/25 via-[#ecece8] to-[#ecece8] p-6">
              <div className="rounded-xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white/95 p-4 shadow-soft">
                <p className="font-mono text-[11px] text-[#8a8a8a]">Script Draft</p>
                <p className="mt-2 text-sm leading-relaxed text-[#26251e]">
                  “Hi there, this is Yulabs calling with a quick reminder about your scheduled product walkthrough. Would tomorrow at 11 AM still work for you?”
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="rounded-full bg-[#ecece8] px-3 py-1 text-[11px] font-medium text-[#0a0a0a]">
                    Warm &amp; concise
                  </span>
                  <span className="rounded-full bg-[#ecece8] px-3 py-1 text-[11px] text-[#5c5c5c]">
                    Bilingual ready
                  </span>
                </div>
              </div>
              <div className="pt-4">
                <p className="text-sm font-medium text-[#0a0a0a]">All-in-one prompt &amp; voice workbench</p>
                <p className="mt-0.5 text-xs text-[#5c5c5c]">
                  Pair conversational prompts with voices matched to your customer region.
                </p>
              </div>
            </div>

            <div className="flex min-h-[270px] flex-col justify-between rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-6">
              <div className="rounded-xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-4 shadow-soft">
                <p className="text-sm leading-relaxed text-[#0a0a0a]">
                  Good morning! <span className="text-[#8a8a8a]">[warm]</span> Calling from your account team to confirm delivery details.{" "}
                  <span className="text-[#8a8a8a]">[clear]</span> Press or say yes whenever you are ready to proceed.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[color-mix(in_srgb,#0a0a0a_8%,#f7f7f4)] pt-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#26251e]">
                    <span className="rounded-full bg-[#ecece8] px-2.5 py-1">
                      {languageLabel(voicePrimaryLang(activeVoice))}
                    </span>
                    <span className="rounded-full bg-[#ecece8] px-2.5 py-1">{activeVoice.speaker}</span>
                  </div>
                  <Button
                    size="sm"
                    className="rounded-full px-4"
                    onClick={() => {
                      const lang = voicePrimaryLang(activeVoice);
                      playSample(
                        "s3-sample",
                        PREVIEW_TEXT[lang] ?? PREVIEW_TEXT["en-IN"],
                        lang,
                      );
                    }}
                  >
                    {speakingId === "s3-sample" ? "Pause" : "Play"}
                  </Button>
                </div>
              </div>
              <div className="pt-4">
                <p className="text-sm font-medium text-[#0a0a0a]">Expressive speech preview</p>
                <p className="mt-0.5 text-xs text-[#5c5c5c]">
                  Test clarity and pronunciation right inside Yulabs before deploying campaigns.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STUDIO_FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-5"
              >
                <feat.icon className="size-4 text-[#0a0a0a]" />
                <p className="mt-4 text-sm font-medium text-[#0a0a0a]">{feat.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5c5c5c]">{feat.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] px-5 py-3.5 text-xs">
            <span className="text-[#5c5c5c]">
              <strong className="font-medium text-[#0a0a0a]">[Featured Partner Placeholder]</strong> —{" "}
              [Insert short verified description of multilingual CRM deployment]
            </span>
            <Button variant="secondary" size="sm" className="rounded-full" asChild>
              <Link to={workspaceRoute("/agent-builder")}>Get started</Link>
            </Button>
          </div>
        </section>

        {/* s4: Deploy agents */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="text-xs font-medium text-[#8a8a8a]">Voice Agents</p>
              <h2 className="font-display mt-1.5 text-3xl font-medium tracking-tight text-[#0a0a0a] sm:text-4xl">
                Deploy agents that talk, qualify, and update your CRM
              </h2>
              <div className="mt-4">
                <Button className="rounded-full" asChild>
                  <Link to={workspaceRoute("/voice-agents")}>Learn more</Link>
                </Button>
              </div>
            </div>
            <p className="text-[15px] leading-relaxed text-[#5c5c5c]">
              Launch reliable outbound voice agents for qualification, reminders, and feedback collection — capturing agent variables cleanly into call history and deal pipelines.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {/* Omnichannel / Conversation preview */}
            <div className="flex flex-col justify-between rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-6">
              <div className="space-y-2.5">
                <div className="ml-auto max-w-[82%] rounded-2xl bg-[#0a0a0a] px-4 py-2.5 text-xs text-white">
                  “Can we confirm your renewal callback for Friday at 3 PM?”
                </div>
                <div className="max-w-[82%] rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white px-4 py-2.5 text-xs text-[#26251e]">
                  “Yes, Friday 3 PM works well — please send the summary.”
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] px-3.5 py-2 text-[11px] font-mono text-[#5c5c5c]">
                  <span>calls.answers → callback_slot: &quot;Fri 15:00&quot;</span>
                  <span className="text-[#0a0a0a]">Synced</span>
                </div>
              </div>
              <div className="pt-5">
                <p className="text-sm font-medium text-[#0a0a0a]">Voice &amp; CRM variable sync</p>
                <p className="mt-0.5 text-xs text-[#5c5c5c]">
                  Every turn extracts structured answers without manual call wrap-up notes.
                </p>
              </div>
            </div>

            {/* Chart preview (explicit sample UI illustration) */}
            <div className="flex flex-col justify-between rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-6">
              <div className="rounded-xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-4 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#0a0a0a]">Campaign Outcome Overview</span>
                  <span className="font-mono text-[10px] text-[#8a8a8a]">Sample preview</span>
                </div>
                <svg viewBox="0 0 320 96" className="mt-3 h-24 w-full" aria-hidden="true">
                  <path
                    d="M 8 82 C 56 76, 86 64, 130 58 C 174 52, 212 36, 255 24 C 282 17, 298 15, 312 12 L 312 92 L 8 92 Z"
                    fill="#ecece8"
                  />
                  <path
                    d="M 8 82 C 56 76, 86 64, 130 58 C 174 52, 212 36, 255 24 C 282 17, 298 15, 312 12"
                    fill="none"
                    stroke="#0a0a0a"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <div className="pt-5">
                <p className="text-sm font-medium text-[#0a0a0a]">Live call outcomes &amp; transcripts</p>
                <p className="mt-0.5 text-xs text-[#5c5c5c]">
                  Monitor completed calls, answer distributions, and recordings in Call History.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {AGENT_PILLARS.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-5"
              >
                <p className="text-sm font-medium text-[#0a0a0a]">{card.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5c5c5c]">{card.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] px-5 py-3.5 text-xs">
            <span className="text-[#5c5c5c]">
              <strong className="font-medium text-[#0a0a0a]">[Case Study Placeholder]</strong> — [Add verified metric or customer quote here]
            </span>
            <Button variant="secondary" size="sm" className="rounded-full" asChild>
              <Link to="/docs/$slug" params={{ slug: "introduction" }}>
                Read docs
              </Link>
            </Button>
          </div>
        </section>

        {/* s5: Build anything with a host of APIs */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="text-xs font-medium text-[#8a8a8a]">Yulabs API</p>
              <h2 className="font-display mt-1.5 text-3xl font-medium tracking-tight text-[#0a0a0a] sm:text-4xl">
                Or build anything with structured CRM APIs
              </h2>
              <div className="mt-4">
                <Button className="rounded-full" asChild>
                  <Link to="/docs/$slug" params={{ slug: "api" }}>
                    Explore docs
                  </Link>
                </Button>
              </div>
            </div>
            <p className="text-[15px] leading-relaxed text-[#5c5c5c]">
              Connect existing lead sources, webhook consumers, and voice triggers using predictable HTTP endpoints and tenant-scoped security tokens.
            </p>
          </div>

          <div className="mt-10 space-y-6">
            {API_ROWS.map((row) => (
              <div
                key={row.title}
                className="grid gap-6 rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center"
              >
                <div>
                  <h3 className="font-display text-xl font-medium text-[#0a0a0a]">{row.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5c5c5c]">{row.body}</p>
                  <Link
                    to="/docs/$slug"
                    params={{ slug: row.docsSlug }}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#0a0a0a] hover:underline"
                  >
                    Read endpoint guide <ArrowRight className="size-3.5" />
                  </Link>
                </div>
                <div className="relative rounded-xl bg-[#0a0a0a] p-4 text-[#f7f7f4]">
                  <button
                    type="button"
                    aria-label={`Copy ${row.title} snippet`}
                    onClick={() => copySnippet(row.title, row.code)}
                    className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[10px] font-medium text-white/80 hover:bg-white/20"
                  >
                    {copiedApi === row.title ? (
                      <>
                        <Check className="size-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" /> Copy
                      </>
                    )}
                  </button>
                  <pre className="overflow-x-auto pr-16 font-mono text-[11px] leading-relaxed text-[#ecece8]">
                    <code>{row.code}</code>
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* s6: Showcasing Impact */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="text-center">
            <h2 className="font-display mx-auto max-w-lg text-3xl font-medium tracking-tight text-[#0a0a0a] sm:text-4xl">
              Showcasing real-world voice CRM workflows
            </h2>
            <div className="mt-5 inline-flex rounded-full border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-1">
              {(["studio", "agents"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setImpactFilter(tab)}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-xs font-medium transition",
                    impactFilter === tab
                      ? "bg-white text-[#0a0a0a] shadow-sm"
                      : "text-[#5c5c5c] hover:text-[#0a0a0a]",
                  )}
                >
                  {tab === "studio" ? "All Workflows" : "Voice Agents"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {visibleStories.map((story) => (
              <div
                key={story.title}
                className={cn(
                  "flex min-h-[240px] flex-col justify-between rounded-2xl bg-gradient-to-br p-6 text-white",
                  story.gradient,
                )}
              >
                <span className="inline-flex w-fit rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium backdrop-blur-sm">
                  {story.tag}
                </span>
                <div>
                  <p className="text-base font-medium leading-snug">{story.title}</p>
                  <p className="mt-2 font-mono text-[11px] text-white/75">{story.placeholder}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* s7: Engineering & Product Timeline */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <h2 className="font-display max-w-md text-3xl font-medium tracking-tight text-[#0a0a0a] sm:text-4xl">
              Engineering built around reliable voice conversations
            </h2>
            <p className="text-[15px] leading-relaxed text-[#5c5c5c]">
              Every layer of Yulabs connects conversational voice models directly to structured database state so teams never lose context after a call ends.
            </p>
          </div>

          <div className="mt-8 rounded-3xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] px-6 py-10">
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                aria-label="Previous milestone"
                onClick={() => setMilestoneIdx((i) => Math.max(0, i - 1))}
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] text-[#0a0a0a] transition hover:bg-white"
              >
                <ChevronLeft className="size-4" />
              </button>

              <div className="flex flex-1 items-center justify-between gap-2 px-4">
                {MILESTONES.map((m, idx) => (
                  <button
                    key={m.version}
                    type="button"
                    onClick={() => setMilestoneIdx(idx)}
                    className="group flex flex-1 flex-col items-center gap-2"
                  >
                    <span
                      className={cn(
                        "h-8 w-1 rounded-full transition-all",
                        milestoneIdx === idx
                          ? "h-12 w-1.5 bg-[#0a0a0a]"
                          : "bg-[color-mix(in_srgb,#0a0a0a_20%,#f7f7f4)] group-hover:bg-[#5c5c5c]",
                      )}
                    />
                    <span
                      className={cn(
                        "text-[11px] font-medium",
                        milestoneIdx === idx ? "text-[#0a0a0a]" : "text-[#8a8a8a]",
                      )}
                    >
                      {m.version}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-label="Next milestone"
                onClick={() => setMilestoneIdx((i) => Math.min(MILESTONES.length - 1, i + 1))}
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] text-[#0a0a0a] transition hover:bg-white"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="mx-auto mt-6 max-w-lg text-center">
              <p className="text-sm font-medium text-[#0a0a0a]">{MILESTONES[milestoneIdx].summary}</p>
              <p className="mt-1 font-mono text-[11px] text-[#8a8a8a]">
                {MILESTONES[milestoneIdx].date}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[0.8fr_1.1fr_1.1fr] lg:items-center">
            <div>
              <p className="text-sm leading-relaxed text-[#5c5c5c]">
                Advancing from voice selection and agent scripting into campaign orchestration and CRM pipeline automation.
              </p>
              <Button variant="secondary" size="sm" className="mt-4 rounded-full" asChild>
                <Link to="/docs/$slug" params={{ slug: "introduction" }}>
                  Learn more <ChevronRight className="size-3.5" />
                </Link>
              </Button>
            </div>
            <Link
              to="/docs/$slug"
              params={{ slug: "introduction" }}
              className="group overflow-hidden rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4]"
            >
              <div className="flex h-28 items-start bg-gradient-to-br from-[#233a75] via-[#a34d5f] to-[#984b86] p-3">
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-[#0a0a0a]">
                  Architecture
                </span>
              </div>
              <p className="p-4 text-xs font-medium text-[#0a0a0a] group-hover:underline">
                Server-side voice orchestration &amp; answer extraction
              </p>
            </Link>
            <Link
              to="/docs/$slug"
              params={{ slug: "api" }}
              className="group overflow-hidden rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4]"
            >
              <div className="flex h-28 items-start bg-gradient-to-br from-[#275148] via-[#6b763f] to-[#2e523a] p-3">
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-[#0a0a0a]">
                  Campaigns
                </span>
              </div>
              <p className="p-4 text-xs font-medium text-[#0a0a0a] group-hover:underline">
                Cohort streaming and signed webhook verification
              </p>
            </Link>
          </div>
        </section>

        {/* s8: Safety, built in */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <h2 className="font-display text-3xl font-medium tracking-tight text-[#0a0a0a] sm:text-4xl">
                Safety, built in
              </h2>
              <div className="mt-4">
                <Button className="rounded-full" asChild>
                  <Link to="/docs/$slug" params={{ slug: "introduction" }}>
                    Learn more
                  </Link>
                </Button>
              </div>
            </div>
            <p className="text-[15px] leading-relaxed text-[#5c5c5c]">
              Built with multi-tenant workspace isolation, consent gating before calls, and hashed webhook token checks.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {SAFETY_CARDS.map((card) => (
              <div
                key={card.title}
                className="flex flex-col justify-between rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-6"
              >
                <div className="flex h-36 items-center justify-center">
                  {card.shape === "circle" ? (
                    <ShieldCheck className="size-16 stroke-[1.2] text-[#0a0a0a]" />
                  ) : card.shape === "polygon" ? (
                    <Layers className="size-16 stroke-[1.2] text-[#0a0a0a]" />
                  ) : (
                    <GitBranch className="size-16 stroke-[1.2] text-[#0a0a0a]" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-[#0a0a0a]">{card.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5c5c5c]">{card.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* s9: Latest updates */}
        <section className="border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-3xl font-medium tracking-tight text-[#0a0a0a]">
              Latest updates
            </h2>
            <Button variant="secondary" size="sm" className="rounded-full" asChild>
              <Link to="/docs/$slug" params={{ slug: "introduction" }}>
                All documentation
              </Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {UPDATES.map((item) => (
              <Link
                key={item.title}
                to="/docs/$slug"
                params={{ slug: item.slug }}
                className="group overflow-hidden rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] transition hover:bg-white"
              >
                <div className={cn("h-40 bg-gradient-to-br p-4", item.gradient)}>
                  <span className="inline-flex rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#0a0a0a]">
                    {item.tag}
                  </span>
                </div>
                <div className="p-5">
                  <p className="text-sm font-medium leading-snug text-[#0a0a0a] group-hover:underline">
                    {item.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
