// Pricing and credits maths. Money is stored as integer paise; 1 credit = Rs 1.
// Underlying engine rates (INR) shown for reference; checked 28 Nov 2026.

export const VOICE_ENGINE_PER_MIN_PAISE = 300; // "from Rs 3 a minute"
export const PLATFORM_FEE_PER_MIN_PAISE = 200; // Clario's own +Rs 2 per minute on top of the voice engine
export const PAYG_RATE_PER_MIN_PAISE = VOICE_ENGINE_PER_MIN_PAISE + PLATFORM_FEE_PER_MIN_PAISE; // Rs 5

export const MIN_TOPUP_RUPEES = 1;
export const MAX_TOPUP_RUPEES = 10_000_000;

export type PlanId = "payg" | "starter" | "pro" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  tagline: string;
  /** One-off monthly purchase price in paise (0 = no subscription). */
  pricePaise: number;
  /** Credits added to the wallet when the plan is bought, in paise. */
  creditsPaise: number;
  /** What each started call minute costs on this plan, in paise. */
  ratePerMinPaise: number;
  features: string[];
  highlight?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "For a small team trying AI calling",
    pricePaise: 99_900,
    creditsPaise: 99_900,
    ratePerMinPaise: 500,
    features: [
      "Rs 999 of call credits included",
      "Rs 5.00 per call minute (voice engine Rs 3 + platform Rs 2)",
      "Up to 3 voice agents",
      "Full voice catalog with previews",
      "Do-not-contact registry",
      "Email support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "For sales teams calling every day",
    pricePaise: 499_900,
    creditsPaise: 549_900,
    ratePerMinPaise: 450,
    features: [
      "Rs 5,499 of call credits (10% bonus)",
      "Rs 4.50 per call minute (voice engine Rs 3 + platform Rs 1.50)",
      "Up to 15 voice agents",
      "Campaigns and chat-based agent builder",
      "Usage and cost analytics",
      "Priority support",
    ],
    highlight: true,
  },
  {
    id: "business",
    name: "Business",
    tagline: "For high-volume and multi-team operations",
    pricePaise: 1_999_900,
    creditsPaise: 2_399_900,
    ratePerMinPaise: 400,
    features: [
      "Rs 23,999 of call credits (20% bonus)",
      "Rs 4.00 per call minute (voice engine Rs 3 + platform Rs 1)",
      "Unlimited voice agents",
      "API and MCP access",
      "Roles, hierarchy and compliance log export",
      "Dedicated onboarding",
    ],
  },
  {
    id: "payg",
    name: "Pay as you go",
    tagline: "Top up any amount, no subscription",
    pricePaise: 0,
    creditsPaise: 0,
    ratePerMinPaise: PAYG_RATE_PER_MIN_PAISE,
    features: [
      "Top up from Rs 1, no upper limit in the app",
      "Rs 5.00 per call minute (voice engine Rs 3 + platform Rs 2)",
      "Credits never expire",
      "All core features",
    ],
  },
];

export function getPlan(id: string | null | undefined): Plan {
  return PLANS.find((plan) => plan.id === id) ?? PLANS.find((plan) => plan.id === "payg")!;
}

/** Each started minute is billed in full (matches how the voice engine bills a connected call). */
export function billableMinutes(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0;
  return Math.ceil(durationSeconds / 60);
}

export function callCostPaise(durationSeconds: number, ratePerMinPaise: number): number {
  return billableMinutes(durationSeconds) * ratePerMinPaise;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  return `Rs ${rupees.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** Validates a pay-as-you-go top-up in rupees; returns paise or throws a user-readable error. */
export function topupAmountToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) throw new Error("Enter a valid amount");
  if (rupees < MIN_TOPUP_RUPEES) throw new Error(`Minimum top-up is Rs ${MIN_TOPUP_RUPEES}`);
  if (rupees > MAX_TOPUP_RUPEES)
    throw new Error(`Maximum top-up per payment is Rs ${MAX_TOPUP_RUPEES.toLocaleString("en-IN")}`);
  return rupeesToPaise(rupees);
}

/** Engine reference rates (INR). Volume-tier columns are the engine's own volume levels. */
export type EngineRateRow = { item: string; unit: string; prices: string[]; note?: string };
export type EngineRateGroup = { group: string; columns: string[]; rows: EngineRateRow[] };

const TIERS = ["Pay as you go", "Pro", "Growth", "Business"];

export const ENGINE_RATES: EngineRateGroup[] = [
  {
    group: "Voice agent calls (what Clario bills per call minute)",
    columns: ["Voice engine rate"],
    rows: [
      {
        item: "Voice agent call",
        unit: "per minute",
        prices: ["from Rs 3.00"],
        note: "Platform fee of Rs 2.00 per minute is added on pay as you go (Rs 5.00 total)",
      },
    ],
  },
  {
    group: "Text to speech (voices)",
    columns: TIERS,
    rows: [
      {
        item: "Flash voices (real-time, streaming)",
        unit: "per 1,000 characters",
        prices: ["Rs 2.00", "Rs 1.85", "Rs 1.70", "Rs 1.60"],
      },
      {
        item: "Classic voices (real-time, streaming)",
        unit: "per 1,000 characters",
        prices: ["Rs 3.00", "Rs 2.85", "Rs 2.70", "Rs 2.60"],
      },
      {
        item: "Voice cloning (real-time)",
        unit: "per 1,000 characters",
        prices: ["Rs 2.00", "Rs 2.00", "Rs 2.00", "Rs 2.00"],
      },
    ],
  },
  {
    group: "Speech to text",
    columns: TIERS,
    rows: [
      {
        item: "Real-time or batch",
        unit: "per minute",
        prices: ["Rs 0.49", "Rs 0.45", "Rs 0.41", "Rs 0.38"],
      },
      {
        item: "Batch with diarization",
        unit: "per minute",
        prices: ["Rs 0.59", "Rs 0.54", "Rs 0.50", "Rs 0.47"],
      },
      {
        item: "Language identification",
        unit: "per 1,000 characters",
        prices: ["Rs 0.35", "Rs 0.35", "Rs 0.31", "Rs 0.29"],
      },
    ],
  },
  {
    group: "Translate and Transliterate",
    columns: TIERS,
    rows: [
      {
        item: "Translate (formal and colloquial)",
        unit: "per 1,000 characters",
        prices: ["Rs 2.00", "Rs 1.70", "Rs 1.50", "Rs 1.35"],
      },
      {
        item: "Transliterate",
        unit: "per 1,000 characters",
        prices: ["Rs 2.00", "Rs 2.00", "Rs 1.80", "Rs 1.70"],
      },
      {
        item: "Document translation",
        unit: "per 1,000 characters",
        prices: ["Rs 5.00", "Rs 5.00", "Rs 4.50", "Rs 4.00"],
      },
    ],
  },
  {
    group: "LLM",
    columns: ["Input", "Cached input", "Output"],
    rows: [
      {
        item: "Conversation model 105B (introductory)",
        unit: "per 1M tokens",
        prices: ["Rs 10.00", "Rs 0.25", "Rs 25.00"],
      },
      {
        item: "Open model, small",
        unit: "per 1M tokens",
        prices: ["Rs 35.00", "Rs 10.00", "Rs 90.00"],
      },
      {
        item: "Open model, large",
        unit: "per 1M tokens",
        prices: ["Rs 126.00", "Rs 20.00", "Rs 390.00"],
      },
      {
        item: "Open model, large (fast)",
        unit: "per 1M tokens",
        prices: ["Rs 13.50", "Rs 2.50", "Rs 45.00"],
      },
      {
        item: "Open model, fast reasoning",
        unit: "per 1M tokens",
        prices: ["Rs 25.00", "Rs 0.50", "Rs 105.00"],
      },
    ],
  },
  {
    group: "Document AI",
    columns: TIERS,
    rows: [
      {
        item: "Parse API",
        unit: "per page",
        prices: ["Rs 0.50", "Rs 0.50", "Rs 0.50", "Rs 0.375"],
      },
      {
        item: "Extraction API",
        unit: "per page",
        prices: ["Rs 1.00", "Rs 1.00", "Rs 1.00", "Rs 0.80"],
      },
    ],
  },
  {
    group: "Dubbing",
    columns: TIERS,
    rows: [
      {
        item: "Audio and video dubbing",
        unit: "per minute",
        prices: ["Rs 40.00", "Rs 36.00", "Rs 31.98", "Rs 30.00"],
      },
    ],
  },
];
