export const VOICE_ENGINE_PER_MIN_PAISE = 300;
export const PLATFORM_FEE_PER_MIN_PAISE = 200;
export const PAYG_RATE_PER_MIN_PAISE = VOICE_ENGINE_PER_MIN_PAISE + PLATFORM_FEE_PER_MIN_PAISE;

export const MIN_TOPUP_RUPEES = 1;
export const MAX_TOPUP_RUPEES = 10_000_000;

export type PlanId = "payg" | "starter" | "pro" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  tagline: string;
  pricePaise: number;
  creditsPaise: number;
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
      "Rs 5.00 per call minute",
      "Up to 3 voice agents",
      "Full voice catalog with previews",
      "Do-not-contact registry",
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
      "Rs 4.50 per call minute",
      "Up to 15 voice agents",
      "Campaigns and chat agent builder",
      "Usage and cost analytics",
    ],
    highlight: true,
  },
  {
    id: "business",
    name: "Business",
    tagline: "For high-volume operations",
    pricePaise: 1_999_900,
    creditsPaise: 2_399_900,
    ratePerMinPaise: 400,
    features: [
      "Rs 23,999 of call credits (20% bonus)",
      "Rs 4.00 per call minute",
      "Unlimited voice agents",
      "API and MCP access",
      "Roles & compliance log export",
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
      "Top up from Rs 1",
      "Rs 5.00 per call minute",
      "Credits never expire",
      "All core features",
    ],
  },
];

export function getPlan(id: string | null | undefined): Plan {
  return PLANS.find((plan) => plan.id === id) ?? PLANS.find((plan) => plan.id === "payg")!;
}

export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  return `Rs ${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function topupAmountToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) throw new Error("Enter a valid amount");
  if (rupees < MIN_TOPUP_RUPEES) throw new Error(`Minimum top-up is Rs ${MIN_TOPUP_RUPEES}`);
  if (rupees > MAX_TOPUP_RUPEES) throw new Error(`Maximum top-up is Rs ${MAX_TOPUP_RUPEES}`);
  return Math.round(rupees * 100);
}
