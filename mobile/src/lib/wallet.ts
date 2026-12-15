import { supabase } from "./supabase";
import { PAYG_RATE_PER_MIN_PAISE } from "./pricing";

export type WalletSummary = {
  plan: string;
  billingEnabled: boolean;
  balancePaise: number;
  ratePerMinPaise: number;
  creditsCount: number;
  talkMinutesCount: number;
};

export async function fetchOrgWalletSummary(
  orgId: string,
  fallbackPlan = "payg",
  fallbackBalancePaise = 0,
): Promise<WalletSummary> {
  const [{ data: planRow }, { data: walletRow }] = await Promise.all([
    supabase
      .from("organization_plans")
      .select("plan, billing_enabled, rate_per_min_paise")
      .eq("organization_id", orgId)
      .maybeSingle(),
    supabase
      .from("credit_wallets")
      .select("balance_paise")
      .eq("organization_id", orgId)
      .maybeSingle(),
  ]);

  const balancePaise = Number(walletRow?.balance_paise ?? fallbackBalancePaise ?? 0);
  const ratePerMinPaise = Number(planRow?.rate_per_min_paise ?? PAYG_RATE_PER_MIN_PAISE);
  return {
    plan: String(planRow?.plan ?? fallbackPlan ?? "payg"),
    billingEnabled: Boolean(planRow?.billing_enabled),
    balancePaise,
    ratePerMinPaise,
    creditsCount: Math.max(0, Math.floor(balancePaise / 100)),
    talkMinutesCount: ratePerMinPaise > 0 ? Math.max(0, Math.floor(balancePaise / ratePerMinPaise)) : 0,
  };
}
