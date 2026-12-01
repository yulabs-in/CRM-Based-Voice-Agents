import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AudioLines, Check, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PromoBar, PublicFooter, SiteNav, useGoToBilling } from "@/components/app/PublicShell";
import { useSignedIn } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import {
  callCostPaise,
  ENGINE_RATES,
  formatRupees,
  PAYG_RATE_PER_MIN_PAISE,
  PLANS,
  PLATFORM_FEE_PER_MIN_PAISE,
  VOICE_ENGINE_PER_MIN_PAISE,
  type Plan,
} from "@/lib/pricing";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Yulabs" },
      {
        name: "description",
        content:
          "Flexible prepaid pricing for AI voice agents, voice studio, and CRM calling in Indian rupees.",
      },
      { property: "og:title", content: "Pricing — Yulabs" },
    ],
  }),
  component: PricingPage,
});

const SURFACES = [
  { id: "studio", label: "Voice Studio", dot: "bg-[#c0542c]" },
  { id: "agents", label: "Voice Agents", dot: "bg-[#4a6b65]" },
  { id: "api", label: "Yulabs API", dot: "bg-[#5c5c5c]" },
] as const;

const CAPABILITIES = [
  { id: "agents", label: "Voice Agents", minPlan: "payg" },
  { id: "studio", label: "Voice Previews", minPlan: "payg" },
  { id: "campaigns", label: "Call Campaigns", minPlan: "pro" },
  { id: "api", label: "REST API & MCP", minPlan: "pro" },
] as const;

const COMPARE_CATEGORIES = [
  { id: "agents", label: "Voice Agents" },
  { id: "studio", label: "Voice Studio" },
  { id: "crm", label: "Campaigns & CRM" },
  { id: "engine", label: "Engine Reference Rates" },
] as const;

const COMPARE_MATRICES: Record<
  "agents" | "studio" | "crm",
  { label: string; values: (string | boolean)[] }[]
> = {
  agents: [
    {
      label: "Prepaid credits included",
      values: ["Top up from Rs 1", "Rs 999", "Rs 5,499 (10% bonus)", "Rs 23,999 (20% bonus)"],
    },
    { label: "Call rate per minute", values: ["Rs 5.00", "Rs 5.00", "Rs 4.50", "Rs 4.00"] },
    { label: "Active voice agents", values: ["1", "Up to 3", "Up to 15", "Unlimited"] },
    { label: "Consent confirmation gate", values: [true, true, true, true] },
    { label: "One active call per number", values: [true, true, true, true] },
    { label: "Usage & cost analytics", values: [false, false, true, true] },
  ],
  studio: [
    { label: "Multilingual voice catalog", values: [true, true, true, true] },
    { label: "Regional Indian language previews", values: [true, true, true, true] },
    { label: "Agent prompt builder", values: [true, true, true, true] },
    { label: "Structured agent variables", values: [true, true, true, true] },
    { label: "Priority voice support", values: [false, false, true, true] },
  ],
  crm: [
    { label: "CSV / Excel lead import", values: [true, true, true, true] },
    { label: "Do-not-contact registry", values: [true, true, true, true] },
    { label: "Automated CRM outcome sync", values: [true, true, true, true] },
    { label: "REST API & MCP server access", values: [false, false, true, true] },
    { label: "Roles, hierarchy & audit export", values: [false, false, false, true] },
  ],
};

const FAQS = [
  {
    q: "How do credits and call minutes work?",
    a: "1 credit equals Rs 1. Every started connected call minute is deducted from your workspace wallet at your plan's per-minute rate. Calls that do not connect are not billed.",
  },
  {
    q: "Do unused prepaid credits expire?",
    a: "Pay-as-you-go and plan credits remain in your workspace wallet until used for voice calls or studio tools.",
  },
  {
    q: "What is included in the per-minute call rate?",
    a: "Each minute covers speech recognition, multilingual voice synthesis, LLM orchestration, telephony, and CRM variable extraction.",
  },
  {
    q: "Do you offer annual billing, and how does it work?",
    a: "Yes. Choosing Yearly applies 2 free months across paid plans (equivalent to paying 10 months for 12 months of plan credits).",
  },
  {
    q: "Can I switch plans or top up any custom amount?",
    a: "Yes. You can top up any amount starting from Rs 1 on Pay as you go or switch between Starter, Pro, and Business inside Billing at any time.",
  },
  {
    q: "How are consent and do-not-contact rules handled?",
    a: "All calling flows require explicit consent verification and respect your workspace do-not-contact registry, allowing at most one active call per number at a time.",
  },
];

// Display order matching s0: Pay as you go (free entry) -> Starter -> Pro (Popular) -> Business
const DISPLAY_PLAN_IDS = ["payg", "starter", "pro", "business"] as const;

function displayMonthlyPaise(plan: Plan, yearly: boolean): number {
  if (plan.pricePaise <= 0) return 0;
  return yearly ? Math.round((plan.pricePaise * 10) / 12) : plan.pricePaise;
}

function PricingPage() {
  const [surface, setSurface] = useState<(typeof SURFACES)[number]["id"]>("agents");
  const [yearly, setYearly] = useState(false);
  const [minutes, setMinutes] = useState(500);
  const [selectedCaps, setSelectedCaps] = useState<string[]>(["agents", "studio"]);
  const [compareTab, setCompareTab] = useState<(typeof COMPARE_CATEGORIES)[number]["id"]>("agents");

  const goToBilling = useGoToBilling();
  const signedIn = useSignedIn();

  const orderedPlans = DISPLAY_PLAN_IDS.map((id) => PLANS.find((p) => p.id === id)!);
  const requiresPro = selectedCaps.includes("campaigns") || selectedCaps.includes("api");
  const recommended =
    minutes >= 3500
      ? PLANS.find((p) => p.id === "business")!
      : minutes >= 300 || requiresPro
        ? PLANS.find((p) => p.id === "pro")!
        : PLANS.find((p) => p.id === "starter")!;

  function toggleCap(id: string) {
    setSelectedCaps((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((item) => item !== id) : prev) : [...prev, id],
    );
  }

  return (
    <div className="marketing-canvas min-h-screen text-[#0a0a0a]">
      <PromoBar />
      <SiteNav />

      <main className="mx-auto max-w-[1300px] px-4 py-10 md:px-6 md:py-14">
        {/* s0: Headline + Surface Tabs + Billing Select */}
        <section>
          <h1 className="font-display text-4xl font-medium tracking-[-0.025em] text-[#0a0a0a] sm:text-5xl">
            Flexible pricing for your needs
          </h1>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center rounded-full border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] p-1">
              {SURFACES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSurface(item.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                    surface === item.id
                      ? "bg-[#ecece8] text-[#0a0a0a] shadow-xs"
                      : "text-[#5c5c5c] hover:text-[#0a0a0a]",
                  )}
                >
                  <span className={cn("size-2 rounded-full", item.dot)} />
                  {item.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-full border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8] p-1 text-xs">
              <button
                type="button"
                onClick={() => setYearly(false)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 font-medium transition",
                  !yearly ? "bg-white text-[#0a0a0a] shadow-xs" : "text-[#5c5c5c]",
                )}
              >
                Monthly billing
              </button>
              <button
                type="button"
                onClick={() => setYearly(true)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 font-medium transition",
                  yearly ? "bg-white text-[#0a0a0a] shadow-xs" : "text-[#5c5c5c]",
                )}
              >
                Yearly billing (save 2 mo)
              </button>
            </div>
          </div>

          {/* s0: 4 Plan Columns separated by dotted vertical guides */}
          <div className="mt-8 grid divide-y divide-dotted divide-[color-mix(in_srgb,#0a0a0a_16%,#f7f7f4)] rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] md:grid-cols-2 md:divide-x md:divide-y-0 xl:grid-cols-4">
            {orderedPlans.map((plan, idx) => {
              const isPopular = Boolean(plan.highlight);
              const monthlyPaise = displayMonthlyPaise(plan, yearly);
              const prevName = idx > 0 ? orderedPlans[idx - 1]?.name : null;

              return (
                <div key={plan.id} className="flex flex-col justify-between p-5">
                  <div>
                    {/* Top soft tile (colored grainy gradient only on Popular plan) */}
                    <div
                      className={cn(
                        "flex min-h-[164px] flex-col justify-between rounded-2xl p-4",
                        isPopular
                          ? "bg-gradient-to-br from-[#233a75] via-[#6e5c82] to-[#c0542c] text-white"
                          : "border border-[color-mix(in_srgb,#0a0a0a_8%,#f7f7f4)] bg-[#ecece8] text-[#0a0a0a]",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-display text-lg font-medium">{plan.name}</h2>
                          {isPopular && (
                            <span className="mt-1.5 inline-flex rounded-full border border-white/40 px-2.5 py-0.5 text-[11px] font-medium text-white">
                              Popular
                            </span>
                          )}
                        </div>
                        <span
                          className={cn(
                            "font-mono text-[11px]",
                            isPopular ? "text-white/80" : "text-[#5c5c5c]",
                          )}
                        >
                          {formatRupees(plan.ratePerMinPaise)}/min
                        </span>
                      </div>

                      <div>
                        <p className="font-display text-2xl font-medium tracking-tight">
                          {monthlyPaise > 0 ? formatRupees(monthlyPaise) : "Rs 0"}
                          <span
                            className={cn(
                              "ml-1 text-xs font-normal",
                              isPopular ? "text-white/80" : "text-[#5c5c5c]",
                            )}
                          >
                            {monthlyPaise > 0 ? "per month" : "subscription"}
                          </span>
                        </p>
                        {yearly && plan.pricePaise > 0 && (
                          <p className={cn("mt-0.5 text-[11px]", isPopular ? "text-white/75" : "text-[#5c5c5c]")}>
                            Billed yearly · 2 months free
                          </p>
                        )}
                      </div>
                    </div>

                    <Button
                      className="mt-4 w-full rounded-full bg-[#0a0a0a] text-white hover:bg-[#26251e]"
                      onClick={() => goToBilling(plan.id === "payg" ? undefined : plan.id)}
                    >
                      {plan.pricePaise > 0 ? `Choose ${plan.name}` : "Start pay as you go"}
                    </Button>

                    {prevName && (
                      <p className="mt-5 text-[11px] font-medium text-[#8a8a8a]">
                        Everything in {prevName}, plus ↴
                      </p>
                    )}

                    <ul className={cn("divide-y divide-dotted divide-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] text-xs", prevName ? "mt-2" : "mt-5")}>
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 py-2.5 text-[#26251e]">
                          <AudioLines className="mt-0.5 size-3.5 shrink-0 text-[#5c5c5c]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="mt-6 border-t border-dotted border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] pt-3 text-xs text-[#5c5c5c]">
                    <strong className="font-medium text-[#0a0a0a]">
                      {plan.creditsPaise > 0 ? formatRupees(plan.creditsPaise) : "From Rs 1"}
                    </strong>{" "}
                    {plan.creditsPaise > 0 ? "credits included" : "top up anytime"}
                  </p>
                </div>
              );
            })}
          </div>

          {/* For Businesses + Custom row matching lower half of s0 */}
          <div className="mt-px grid divide-y divide-dotted divide-[color-mix(in_srgb,#0a0a0a_16%,#f7f7f4)] rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] md:grid-cols-4 md:divide-x md:divide-y-0">
            <div className="p-6">
              <p className="font-display text-2xl font-medium tracking-tight text-[#0a0a0a]">
                For Businesses
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#5c5c5c]">
                Dedicated volume pricing, custom voice setups, and workspace hierarchy.
              </p>
            </div>
            <div className="p-5 md:col-span-2 flex flex-col justify-between gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm font-medium text-[#0a0a0a]">Pro · Daily Calling</p>
                  <p className="mt-1 text-xs text-[#5c5c5c]">
                    Up to 15 voice agents, campaign queues, and 10% bonus call credits.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-[#0a0a0a]">Business · Multi-Team</p>
                  <p className="mt-1 text-xs text-[#5c5c5c]">
                    Unlimited agents, REST API &amp; MCP server access, and 20% bonus credits.
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-[#8a8a8a]">
                All workspace plans run on tenant-isolated Supabase rows and private call storage.
              </p>
            </div>
            <div className="flex flex-col justify-between p-5">
              <div className="rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_8%,#f7f7f4)] bg-[#ecece8] p-4">
                <p className="font-display text-lg font-medium text-[#0a0a0a]">Enterprise</p>
                <p className="mt-6 text-lg font-medium text-[#0a0a0a]">Custom pricing</p>
              </div>
              <Button className="mt-4 w-full rounded-full" asChild>
                <Link to={signedIn ? "/billing" : "/auth"} search={signedIn ? undefined : { mode: "signup" }}>
                  Contact us
                </Link>
              </Button>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-[#8a8a8a]">
            Prices are in Indian rupees and exclude applicable taxes.
          </p>
        </section>

        {/* s1: Usage Calculator */}
        <section className="mt-20 border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] pt-14" aria-labelledby="calc-heading">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h2 id="calc-heading" className="font-display max-w-md text-3xl font-medium tracking-tight text-[#0a0a0a]">
              Calculate your costs based on your usage needs
            </h2>
            <Button variant="secondary" size="sm" className="rounded-full" onClick={() => setYearly((v) => !v)}>
              {yearly ? "Yearly billing" : "Monthly billing"}
            </Button>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-start">
            <div className="space-y-7 md:col-span-7">
              <div>
                <p className="flex items-center gap-2 text-xs font-medium text-[#0a0a0a]">
                  <span className="inline-flex size-5 items-center justify-center rounded-full border border-[color-mix(in_srgb,#0a0a0a_20%,#f7f7f4)] font-mono text-[10px]">
                    1
                  </span>
                  Select features and capabilities
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {CAPABILITIES.map((cap) => {
                    const active = selectedCaps.includes(cap.id);
                    return (
                      <button
                        key={cap.id}
                        type="button"
                        onClick={() => toggleCap(cap.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                          active
                            ? "border-[#0a0a0a] bg-[#ecece8] text-[#0a0a0a]"
                            : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white text-[#5c5c5c] hover:text-[#0a0a0a]",
                        )}
                      >
                        {active ? <X className="size-3" /> : <Plus className="size-3" />}
                        {cap.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="flex items-center gap-2 text-xs font-medium text-[#0a0a0a]">
                  <span className="inline-flex size-5 items-center justify-center rounded-full border border-[color-mix(in_srgb,#0a0a0a_20%,#f7f7f4)] font-mono text-[10px]">
                    2
                  </span>
                  Minutes of AI voice calls per month
                </p>
                <div className="mt-3 flex items-center gap-4">
                  <input
                    id="minutes-range"
                    aria-label="Minutes of AI voice calls per month"
                    type="range"
                    min={50}
                    max={10000}
                    step={50}
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value))}
                    className="h-6 flex-1 cursor-pointer accent-[#0a0a0a]"
                  />
                  <span className="shrink-0 font-mono text-xs font-medium text-[#0a0a0a]">
                    {minutes.toLocaleString("en-IN")} min
                  </span>
                </div>
                <div className="mt-1 flex justify-between font-mono text-[11px] text-[#8a8a8a]">
                  <span>50</span>
                  <span>10,000+</span>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-dotted border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] pt-4 text-xs">
                <div className="flex justify-between text-[#5c5c5c]">
                  <span>Voice engine base rate (speech + LLM + telephony)</span>
                  <span className="font-mono text-[#0a0a0a]">
                    {formatRupees(VOICE_ENGINE_PER_MIN_PAISE)}/min
                  </span>
                </div>
                <div className="flex justify-between text-[#5c5c5c]">
                  <span>CRM sync, compliance &amp; platform fee (PAYG)</span>
                  <span className="font-mono text-[#0a0a0a]">
                    {formatRupees(PLATFORM_FEE_PER_MIN_PAISE)}/min ({formatRupees(PAYG_RATE_PER_MIN_PAISE)} total)
                  </span>
                </div>
              </div>
            </div>

            {/* Colored Gradient Recommended Plan Card */}
            <div className="flex min-h-[280px] flex-col justify-between rounded-2xl bg-gradient-to-br from-[#233a75] via-[#6e5c82] to-[#c0542c] p-6 text-white shadow-soft md:col-span-5">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl font-medium">{recommended.name}</p>
                    <p className="text-xs text-white/75">Recommended Plan</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl font-medium">
                      {formatRupees(callCostPaise(minutes * 60, recommended.ratePerMinPaise))}
                    </p>
                    <p className="text-[11px] text-white/75">est. call spend / month</p>
                  </div>
                </div>

                <ul className="mt-6 space-y-2 text-xs text-white/90">
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 shrink-0" /> {formatRupees(recommended.ratePerMinPaise)} per connected minute
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 shrink-0" /> {recommended.features[0]}
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 shrink-0" /> Pause or top up anytime
                  </li>
                </ul>
              </div>

              <Button
                className="mt-8 w-full rounded-full bg-white text-[#0a0a0a] hover:bg-[#ecece8]"
                onClick={() => goToBilling(recommended.id === "payg" ? undefined : recommended.id)}
              >
                Choose {recommended.name}
              </Button>
            </div>
          </div>

          {/* Lower s1: Pilot / Startup Program with isometric cube diagram */}
          <div className="mt-16 grid items-center gap-8 border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] pt-12 md:grid-cols-12">
            <div className="space-y-4 md:col-span-6">
              <h3 className="font-display text-3xl font-medium tracking-tight text-[#0a0a0a]">
                Start calling in minutes
              </h3>
              <p className="max-w-md text-sm leading-relaxed text-[#5c5c5c]">
                Test real conversational voice agents on your own CRM contact lists using prepaid Pay-as-you-go credits starting from Rs 1, with no long-term lock-in.
              </p>
              <div className="flex gap-8 pt-2">
                <div>
                  <p className="font-display text-lg font-medium text-[#0a0a0a]">From Rs 1</p>
                  <p className="text-xs text-[#8a8a8a]">Minimum top-up</p>
                </div>
                <div>
                  <p className="font-display text-lg font-medium text-[#0a0a0a]">No expiry</p>
                  <p className="text-xs text-[#8a8a8a]">Wallet credit balance</p>
                </div>
              </div>
              <Button variant="secondary" size="sm" className="rounded-full" asChild>
                <Link to="/docs/$slug" params={{ slug: "introduction" }}>
                  Learn more
                </Link>
              </Button>
            </div>

            <div className="flex justify-center md:col-span-6">
              <svg viewBox="0 0 260 200" className="h-44 w-auto text-[#0a0a0a]" aria-hidden="true">
                <g fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.1">
                  <polygon points="130,18 182,46 130,74 78,46" />
                  <polygon points="78,46 130,74 130,104 78,76" />
                  <polygon points="182,46 130,74 130,104 182,76" />
                  <polygon points="130,66 202,102 130,138 58,102" />
                  <polygon points="58,102 130,138 130,166 58,130" />
                  <polygon points="202,102 130,138 130,166 202,130" />
                  <polygon points="130,116 226,158 130,194 34,158" />
                </g>
              </svg>
            </div>
          </div>
        </section>

        {/* s2: Compare Plans Matrix */}
        <section className="mt-20 border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] pt-14" aria-labelledby="compare-heading">
          <h2 id="compare-heading" className="font-display text-3xl font-medium tracking-tight text-[#0a0a0a]">
            Compare plans
          </h2>

          <div className="mt-6 flex flex-wrap gap-2">
            {COMPARE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCompareTab(cat.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                  compareTab === cat.id
                    ? "border border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] bg-white text-[#0a0a0a] shadow-xs"
                    : "text-[#5c5c5c] hover:text-[#0a0a0a]",
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {compareTab !== "engine" ? (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] text-right">
                    <th className="py-3.5 pr-4 text-left font-medium text-[#5c5c5c]">Feature</th>
                    <th className="px-4 py-3.5 font-medium text-[#0a0a0a]">Pay as you go</th>
                    <th className="px-4 py-3.5 font-medium text-[#0a0a0a]">Starter</th>
                    <th className="px-4 py-3.5 font-medium text-[#0a0a0a]">Pro</th>
                    <th className="pl-4 py-3.5 font-medium text-[#0a0a0a]">Business</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dotted divide-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)]">
                  {COMPARE_MATRICES[compareTab].map((row) => (
                    <tr key={row.label}>
                      <td className="py-3.5 pr-4 text-[#5c5c5c]">{row.label}</td>
                      {row.values.map((val, idx) => (
                        <td key={idx} className="px-4 py-3.5 text-right font-mono text-xs font-medium text-[#0a0a0a] last:pr-0">
                          {typeof val === "boolean" ? (
                            <span className="inline-flex justify-end">
                              {val ? <Check className="size-4 text-[#0a0a0a]" /> : <Minus className="size-4 text-[#8a8a8a]" />}
                            </span>
                          ) : (
                            val
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {ENGINE_RATES.map((group) => (
                <div
                  key={group.group}
                  className="overflow-x-auto rounded-xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white"
                >
                  <table className="w-full text-sm">
                    <caption className="border-b border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#ecece8]/40 px-4 py-3 text-left font-medium text-[#0a0a0a]">
                      {group.group}
                    </caption>
                    <thead>
                      <tr className="text-left text-xs text-[#5c5c5c]">
                        <th className="px-4 py-2 font-medium">Item</th>
                        <th className="px-4 py-2 font-medium">Unit</th>
                        {group.columns.map((column) => (
                          <th key={column} className="px-4 py-2 text-right font-medium">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dotted divide-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)]">
                      {group.rows.map((row) => (
                        <tr key={row.item}>
                          <td className="px-4 py-2 text-[#0a0a0a]">
                            {row.item}
                            {row.note && <span className="block text-xs text-[#5c5c5c]">{row.note}</span>}
                          </td>
                          <td className="px-4 py-2 text-[#5c5c5c]">{row.unit}</td>
                          {row.prices.map((price, index) => (
                            <td key={index} className="px-4 py-2 text-right font-mono tabular-nums text-[#0a0a0a]">
                              {price}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* s3: FAQs */}
        <section
          className="mt-20 grid gap-8 border-t border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] pt-14 md:grid-cols-12"
          aria-labelledby="faq-heading"
        >
          <div className="md:col-span-4">
            <h2 id="faq-heading" className="font-display text-3xl font-medium tracking-tight text-[#0a0a0a]">
              FAQs
            </h2>
          </div>
          <div className="md:col-span-8">
            <Accordion type="single" collapsible className="w-full divide-y divide-dotted divide-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)]">
              {FAQS.map((item, i) => (
                <AccordionItem key={item.q} value={`faq-${i}`} className="border-none">
                  <AccordionTrigger className="py-4 text-left text-sm font-medium text-[#0a0a0a] hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-sm leading-relaxed text-[#5c5c5c]">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
