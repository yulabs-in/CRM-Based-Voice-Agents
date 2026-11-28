import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { asApp, type AppClient } from "@/lib/supabase";
import { getPlan, topupAmountToPaise, type PlanId } from "@/lib/pricing";

const orgInput = z.object({ organizationId: z.string().uuid() });

async function memberRole(
  client: AppClient,
  organizationId: string,
  userId: string,
): Promise<string> {
  const { data, error } = await client
    .from("memberships")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) throw new Error("Not a member of this workspace");
  return data.role;
}

async function requireBillingAdmin(
  client: AppClient,
  organizationId: string,
  userId: string,
): Promise<void> {
  const role = await memberRole(client, organizationId, userId);
  if (!["owner", "admin"].includes(role))
    throw new Error("Only owners and admins can manage billing");
}

export type BillingOverview = {
  plan: PlanId;
  billingEnabled: boolean;
  ratePerMinPaise: number;
  periodEnd: string | null;
  balancePaise: number;
  paymentsConfigured: boolean;
  razorpayKeyId: string | null;
  canManage: boolean;
  last30Days: { spentPaise: number; minutes: number; topupPaise: number };
};

export const getBillingOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => orgInput.parse(input))
  .handler(async ({ data, context }): Promise<BillingOverview> => {
    const client = asApp(context.supabase);
    const role = await memberRole(client, data.organizationId, context.userId);
    const { loadOrgBilling } = await import("@/lib/billing.server");
    const { isRazorpayConfigured } = await import("@/lib/razorpay.server");
    const billing = await loadOrgBilling(data.organizationId);
    const canManage = ["owner", "admin"].includes(role);

    let last30Days = { spentPaise: 0, minutes: 0, topupPaise: 0 };
    if (canManage) {
      const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
      const { data: rows } = await (
        client as unknown as {
          from: (t: string) => {
            select: (c: string) => {
              eq: (
                k: string,
                v: string,
              ) => {
                gte: (
                  k: string,
                  v: string,
                ) => Promise<{
                  data:
                    | {
                        kind: string;
                        amount_paise: number;
                        details: { duration_seconds?: number } | null;
                      }[]
                    | null;
                }>;
              };
            };
          };
        }
      )
        .from("credit_transactions")
        .select("kind, amount_paise, details")
        .eq("organization_id", data.organizationId)
        .gte("created_at", since);
      for (const row of rows ?? []) {
        if (row.kind === "usage") {
          last30Days.spentPaise += Math.abs(Number(row.amount_paise));
          last30Days.minutes += Math.ceil(Number(row.details?.duration_seconds ?? 0) / 60);
        } else if (row.kind === "topup" || row.kind === "plan")
          last30Days.topupPaise += Number(row.amount_paise);
      }
      last30Days = { ...last30Days };
    }
    return {
      ...billing,
      paymentsConfigured: isRazorpayConfigured(),
      // The key id is the public half of the Razorpay key pair; it is meant to be sent to the browser.
      razorpayKeyId: isRazorpayConfigured() ? (process.env["RAZORPAY_KEY_ID"] ?? null) : null,
      canManage,
      last30Days,
    };
  });

export type CreditTransaction = {
  id: string;
  kind: string;
  amount_paise: number;
  balance_after_paise: number;
  description: string | null;
  created_at: string;
  call_id: string | null;
  details: { duration_seconds?: number } | null;
};

export const listCreditTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    orgInput
      .extend({
        kind: z
          .enum(["all", "topup", "plan", "usage", "bonus", "refund", "adjustment"])
          .default("all"),
        limit: z.number().int().min(1).max(200).default(50),
        offset: z.number().int().min(0).default(0),
      })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<{ rows: CreditTransaction[]; total: number }> => {
    const client = asApp(context.supabase);
    await requireBillingAdmin(client, data.organizationId, context.userId);
    const { supabaseAdmin } = await import("@/lib/supabase-admin.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabaseAdmin as any)
      .from("credit_transactions")
      .select(
        "id, kind, amount_paise, balance_after_paise, description, created_at, call_id, details",
        { count: "exact" },
      )
      .eq("organization_id", data.organizationId)
      .order("created_at", { ascending: false })
      .range(data.offset, data.offset + data.limit - 1);
    if (data.kind !== "all") query = query.eq("kind", data.kind);
    const { data: rows, count, error } = await query;
    if (error) throw new Error("Could not load credit history");
    return { rows: (rows ?? []) as CreditTransaction[], total: count ?? 0 };
  });

export const createCheckoutOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    orgInput
      .extend({
        purpose: z.enum(["topup", "plan"]),
        rupees: z.number().optional(),
        plan: z.enum(["starter", "pro", "business"]).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const client = asApp(context.supabase);
    await requireBillingAdmin(client, data.organizationId, context.userId);
    const { createRazorpayOrder, razorpayKeys } = await import("@/lib/razorpay.server");
    const { keyId } = razorpayKeys();

    let amountPaise: number;
    let creditsPaise: number;
    let planId: string | null = null;
    if (data.purpose === "plan") {
      if (!data.plan) throw new Error("Choose a plan");
      const plan = getPlan(data.plan);
      amountPaise = plan.pricePaise;
      creditsPaise = plan.creditsPaise;
      planId = plan.id;
    } else {
      amountPaise = topupAmountToPaise(Number(data.rupees));
      creditsPaise = amountPaise;
    }

    const order = await createRazorpayOrder({
      amountPaise,
      receipt: `org_${data.organizationId.slice(0, 8)}_${Date.now()}`,
      notes: { organization_id: data.organizationId, purpose: data.purpose, plan: planId ?? "" },
    });
    const { supabaseAdmin } = await import("@/lib/supabase-admin.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin as any).from("payment_orders").insert({
      organization_id: data.organizationId,
      razorpay_order_id: order.id,
      purpose: data.purpose,
      plan: planId,
      amount_paise: amountPaise,
      credits_paise: creditsPaise,
      created_by: context.userId,
    });
    if (error) throw new Error("Could not start the payment. Try again.");
    return { orderId: order.id, amountPaise, currency: "INR", keyId };
  });

/** Called by checkout's success handler: verifies Razorpay's signature, double-checks the payment, then credits once. */
export const confirmCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    orgInput
      .extend({
        razorpayOrderId: z.string().min(5).max(100),
        razorpayPaymentId: z.string().min(5).max(100),
        razorpaySignature: z.string().min(10).max(200),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const client = asApp(context.supabase);
    await requireBillingAdmin(client, data.organizationId, context.userId);
    const { razorpayKeys, verifyCheckoutSignature, fetchRazorpayPayment } =
      await import("@/lib/razorpay.server");
    const { keySecret } = razorpayKeys();
    if (
      !verifyCheckoutSignature(
        data.razorpayOrderId,
        data.razorpayPaymentId,
        data.razorpaySignature,
        keySecret,
      )
    ) {
      throw new Error(
        "Payment signature could not be verified. If you were charged, contact support with your payment id.",
      );
    }
    const { supabaseAdmin } = await import("@/lib/supabase-admin.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: order } = await (supabaseAdmin as any)
      .from("payment_orders")
      .select("organization_id")
      .eq("razorpay_order_id", data.razorpayOrderId)
      .maybeSingle();
    if (!order || order.organization_id !== data.organizationId)
      throw new Error("This payment does not belong to this workspace");

    const payment = await fetchRazorpayPayment(data.razorpayPaymentId);
    if (
      payment.order_id !== data.razorpayOrderId ||
      !["captured", "authorized"].includes(payment.status)
    ) {
      throw new Error(
        "Razorpay has not confirmed this payment yet. Credits are added automatically once it clears.",
      );
    }
    const { settlePaidOrder } = await import("@/lib/billing.server");
    const result = await settlePaidOrder(
      data.razorpayOrderId,
      data.razorpayPaymentId,
      Number(payment.amount),
    );
    return { credited: result.credited, orderId: data.razorpayOrderId };
  });

export type OrderReceipt = {
  status: "created" | "paid" | "failed";
  purpose: "topup" | "plan";
  planId: PlanId | null;
  amountPaise: number;
  creditsPaise: number;
  balancePaise: number;
  ratePerMinPaise: number;
  currentPlan: PlanId;
  periodEnd: string | null;
  paidAt: string | null;
};

/** Receipt for the success page. The page polls it, so a webhook that lands a moment after checkout still shows up. */
export const getOrderReceipt = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    orgInput.extend({ razorpayOrderId: z.string().min(5).max(100) }).parse(input),
  )
  .handler(async ({ data, context }): Promise<OrderReceipt> => {
    const client = asApp(context.supabase);
    await requireBillingAdmin(client, data.organizationId, context.userId);
    const { supabaseAdmin } = await import("@/lib/supabase-admin.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: order } = await (supabaseAdmin as any)
      .from("payment_orders")
      .select("purpose, plan, amount_paise, credits_paise, status, paid_at")
      .eq("razorpay_order_id", data.razorpayOrderId)
      .eq("organization_id", data.organizationId)
      .maybeSingle();
    if (!order) throw new Error("Payment not found");
    const { loadOrgBilling } = await import("@/lib/billing.server");
    const billing = await loadOrgBilling(data.organizationId);
    return {
      status: order.status,
      purpose: order.purpose,
      planId: order.plan ?? null,
      amountPaise: Number(order.amount_paise),
      creditsPaise: Number(order.credits_paise),
      balancePaise: billing.balancePaise,
      ratePerMinPaise: billing.ratePerMinPaise,
      currentPlan: billing.plan,
      periodEnd: billing.periodEnd,
      paidAt: order.paid_at ?? null,
    };
  });
