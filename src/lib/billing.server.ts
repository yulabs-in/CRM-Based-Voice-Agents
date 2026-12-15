// Server-only credit ledger helpers. All writes use the service role and the idempotent apply_credit() SQL function.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin as typedAdmin } from "@/lib/supabase-admin.server";
import { callCostPaise, getPlan, PAYG_RATE_PER_MIN_PAISE, topupAmountToPaise, type PlanId } from "@/lib/pricing";
import {
  createRazorpayOrder,
  fetchRazorpayPayment,
  razorpayKeys,
  verifyCheckoutSignature,
} from "@/lib/razorpay.server";

// Billing tables are newer than the generated DB types, so use an untyped client here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabaseAdmin = typedAdmin as unknown as SupabaseClient<any>;

export type OrgBilling = {
  plan: PlanId;
  billingEnabled: boolean;
  ratePerMinPaise: number;
  periodEnd: string | null;
  balancePaise: number;
};

export async function loadOrgBilling(orgId: string): Promise<OrgBilling> {
  const [{ data: plan }, { data: wallet }] = await Promise.all([
    supabaseAdmin
      .from("organization_plans")
      .select("plan, billing_enabled, rate_per_min_paise, period_end")
      .eq("organization_id", orgId)
      .maybeSingle(),
    supabaseAdmin
      .from("credit_wallets")
      .select("balance_paise")
      .eq("organization_id", orgId)
      .maybeSingle(),
  ]);
  const planId = getPlan(plan?.plan).id;
  return {
    plan: planId,
    billingEnabled: Boolean(plan?.billing_enabled),
    ratePerMinPaise: Number(plan?.rate_per_min_paise ?? PAYG_RATE_PER_MIN_PAISE),
    periodEnd: plan?.period_end ?? null,
    balancePaise: Number(wallet?.balance_paise ?? 0),
  };
}

/** Throws before a call is placed when a prepaid workspace has no credits left. Workspaces that never bought credits are not gated. */
export async function assertCreditsAvailable(orgId: string): Promise<void> {
  const billing = await loadOrgBilling(orgId);
  if (billing.billingEnabled && billing.balancePaise < billing.ratePerMinPaise) {
    throw new Error("You are out of call credits. Top up in Billing to keep calling.");
  }
}

export async function applyCredit(input: {
  orgId: string;
  kind: "topup" | "plan" | "usage" | "bonus" | "refund" | "adjustment";
  amountPaise: number;
  description: string;
  ref?: string;
  callId?: string;
  details?: Record<string, unknown>;
  by?: string;
}): Promise<{ applied: boolean; balancePaise: number }> {
  const { data, error } = await supabaseAdmin.rpc("apply_credit", {
    _org: input.orgId,
    _kind: input.kind,
    _amount_paise: input.amountPaise,
    _description: input.description,
    _ref: input.ref ?? null,
    _call_id: input.callId ?? null,
    _details: input.details ?? {},
    _by: input.by ?? null,
  } as never);
  if (error) throw new Error(`Could not update credits: ${error.message}`);
  const row = (
    data as unknown as { applied: boolean; balance_paise: number | string }[] | null
  )?.[0];
  return { applied: Boolean(row?.applied), balancePaise: Number(row?.balance_paise ?? 0) };
}

/**
 * Credits a paid Razorpay order exactly once (checkout verify and webhook both call this).
 * The ledger ref is the payment id, so replays are no-ops.
 */
export async function settlePaidOrder(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  paidAmountPaise: number,
): Promise<{ credited: boolean; orgId: string }> {
  const { data: order } = await supabaseAdmin
    .from("payment_orders")
    .select("id, organization_id, purpose, plan, amount_paise, credits_paise, status, created_by")
    .eq("razorpay_order_id", razorpayOrderId)
    .maybeSingle();
  if (!order) throw new Error("Unknown payment order");
  if (Number(order.amount_paise) !== paidAmountPaise)
    throw new Error("Paid amount does not match the order");

  const plan = order.purpose === "plan" ? getPlan(order.plan) : null;
  const result = await applyCredit({
    orgId: order.organization_id,
    kind: plan ? "plan" : "topup",
    amountPaise: Number(order.credits_paise),
    description: plan ? `${plan.name} plan purchase` : "Credit top-up",
    ref: `rzp:${razorpayPaymentId}`,
    details: {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      paid_paise: paidAmountPaise,
    },
    by: order.created_by ?? undefined,
  });

  await supabaseAdmin
    .from("payment_orders")
    .update({
      status: "paid",
      razorpay_payment_id: razorpayPaymentId,
      paid_at: new Date().toISOString(),
    } as never)
    .eq("id", order.id);

  // Buying credits switches the workspace to prepaid billing from now on.
  const planUpdate = plan
    ? {
        plan: plan.id,
        rate_per_min_paise: plan.ratePerMinPaise,
        period_end: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      }
    : {};
  await supabaseAdmin.from("organization_plans").upsert(
    {
      organization_id: order.organization_id,
      billing_enabled: true,
      updated_at: new Date().toISOString(),
      ...planUpdate,
    } as never,
    { onConflict: "organization_id" },
  );
  return { credited: result.applied, orgId: order.organization_id };
}

/** Deducts a finished call's cost once. No-op for workspaces that have not enabled prepaid billing. */
export async function chargeCallCredits(
  orgId: string,
  callId: string,
  durationSeconds: number,
): Promise<number> {
  if (!durationSeconds || durationSeconds <= 0) return 0;
  const billing = await loadOrgBilling(orgId);
  if (!billing.billingEnabled) return 0;
  const cost = callCostPaise(durationSeconds, billing.ratePerMinPaise);
  if (cost <= 0) return 0;
  await applyCredit({
    orgId,
    kind: "usage",
    amountPaise: -cost,
    description: `Call usage (${Math.ceil(durationSeconds / 60)} min)`,
    ref: `call:${callId}`,
    callId,
    details: { duration_seconds: durationSeconds, rate_per_min_paise: billing.ratePerMinPaise },
  });
  return cost;
}

/** Creates a Razorpay order and records a pending payment_orders row for an org. */
export async function createCheckoutPaymentOrder(input: {
  organizationId: string;
  userId: string;
  purpose: "topup" | "plan";
  rupees?: number;
  plan?: "starter" | "pro" | "business";
}): Promise<{ orderId: string; amountPaise: number; creditsPaise: number; currency: "INR"; keyId: string }> {
  const { keyId } = razorpayKeys();
  let amountPaise: number;
  let creditsPaise: number;
  let planId: string | null = null;
  if (input.purpose === "plan") {
    if (!input.plan) throw new Error("Choose a plan");
    const plan = getPlan(input.plan);
    amountPaise = plan.pricePaise;
    creditsPaise = plan.creditsPaise;
    planId = plan.id;
  } else {
    amountPaise = topupAmountToPaise(Number(input.rupees));
    creditsPaise = amountPaise;
  }

  const order = await createRazorpayOrder({
    amountPaise,
    receipt: `org_${input.organizationId.slice(0, 8)}_${Date.now()}`,
    notes: { organization_id: input.organizationId, purpose: input.purpose, plan: planId ?? "" },
  });
  const { error } = await supabaseAdmin.from("payment_orders").insert({
    organization_id: input.organizationId,
    razorpay_order_id: order.id,
    purpose: input.purpose,
    plan: planId,
    amount_paise: amountPaise,
    credits_paise: creditsPaise,
    created_by: input.userId,
  });
  if (error) throw new Error("Could not start the payment. Try again.");
  return { orderId: order.id, amountPaise, creditsPaise, currency: "INR", keyId };
}

/** Verifies Razorpay checkout signature, confirms payment state, and credits the org ledger once. */
export async function confirmCheckoutPayment(input: {
  organizationId?: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ credited: boolean; orderId: string }> {
  const { keySecret } = razorpayKeys();
  if (
    !verifyCheckoutSignature(
      input.razorpayOrderId,
      input.razorpayPaymentId,
      input.razorpaySignature,
      keySecret,
    )
  ) {
    throw new Error(
      "Payment signature could not be verified. If you were charged, contact support with your payment id.",
    );
  }
  const { data: order } = await supabaseAdmin
    .from("payment_orders")
    .select("organization_id")
    .eq("razorpay_order_id", input.razorpayOrderId)
    .maybeSingle();
  if (!order || (input.organizationId && order.organization_id !== input.organizationId)) {
    throw new Error("This payment does not belong to this workspace");
  }

  const payment = await fetchRazorpayPayment(input.razorpayPaymentId);
  if (
    payment.order_id !== input.razorpayOrderId ||
    !["captured", "authorized"].includes(payment.status)
  ) {
    throw new Error(
      "Razorpay has not confirmed this payment yet. Credits are added automatically once it clears.",
    );
  }
  const result = await settlePaidOrder(
    input.razorpayOrderId,
    input.razorpayPaymentId,
    Number(payment.amount),
  );
  return { credited: result.credited, orderId: input.razorpayOrderId };
}
