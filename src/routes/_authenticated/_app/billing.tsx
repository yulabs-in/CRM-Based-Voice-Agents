import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Coins, History, Receipt, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PageHeader } from "@/components/app/PageHeader";
import { PlanGrid } from "@/components/app/PlanCards";
import { useOrg } from "@/lib/org";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { confirmCheckout, createCheckoutOrder, getBillingOverview } from "@/lib/billing.functions";
import {
  formatRupees,
  getPlan,
  MAX_TOPUP_RUPEES,
  MIN_TOPUP_RUPEES,
  PAYG_RATE_PER_MIN_PAISE,
  topupAmountToPaise,
  type Plan,
} from "@/lib/pricing";

export const Route = createFileRoute("/_authenticated/_app/billing")({
  head: () =>
    pageHead(
      "Subscription — Yulabs",
      "Top up call credits, pick a plan and pay securely with Razorpay.",
    ),
  validateSearch: (search: Record<string, unknown>): { plan?: "starter" | "pro" | "business" } =>
    ["starter", "pro", "business"].includes(String(search.plan))
      ? { plan: String(search.plan) as "starter" | "pro" | "business" }
      : {},
  component: BillingPage,
});

type RazorpayCheckout = {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
};
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckout;
  }
}

function loadCheckoutScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Could not load the payment window. Check your connection."));
    document.body.appendChild(script);
  });
}

function friendlyPaymentError(description?: string): string {
  if (description && /website does not match|registered website/i.test(description)) {
    return "Razorpay blocked this payment because this website is not registered on your Razorpay account. Add the site in Razorpay Dashboard, Account & Settings, Website and app settings, then try again. No money was taken.";
  }
  return description ?? "Payment failed";
}

const QUICK_AMOUNTS = [100, 500, 1000, 5000, 10000];

function BillingPage() {
  const { org, email } = useOrg();
  const queryClient = useQueryClient();
  const overviewFn = useServerFn(getBillingOverview);
  const orderFn = useServerFn(createCheckoutOrder);
  const confirmFn = useServerFn(confirmCheckout);
  const navigate = useNavigate();
  const { plan: preselected } = Route.useSearch();
  const [amount, setAmount] = useState("500");
  const [surface, setSurface] = useState<"agents" | "studio" | "api">("agents");
  const [yearly, setYearly] = useState(false);

  const overview = useQuery({
    queryKey: ["billing", org.id],
    queryFn: () => overviewFn({ data: { organizationId: org.id } }),
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["billing", org.id] });

  const pay = useMutation({
    mutationFn: async (
      input: { purpose: "topup"; rupees: number } | { purpose: "plan"; plan: Plan["id"] },
    ) => {
      if (input.purpose === "topup") topupAmountToPaise(input.rupees);
      const order = await orderFn({
        data: {
          organizationId: org.id,
          ...(input.purpose === "topup"
            ? { purpose: "topup" as const, rupees: input.rupees }
            : { purpose: "plan" as const, plan: input.plan as "starter" | "pro" | "business" }),
        },
      });
      await loadCheckoutScript();
      await new Promise<void>((resolve, reject) => {
        const checkout = new window.Razorpay!({
          key: order.keyId,
          order_id: order.orderId,
          amount: order.amountPaise,
          currency: order.currency,
          name: "Yulabs",
          description:
            input.purpose === "plan" ? `${getPlan(input.plan).name} plan` : "Call credits top-up",
          prefill: { email },
          theme: { color: "#0a0a0a" },
          handler: (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            confirmFn({
              data: {
                organizationId: org.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
            })
              .catch(() => undefined)
              .finally(() => {
                void navigate({
                  to: "/billing-success",
                  search: { order: response.razorpay_order_id },
                });
                resolve();
              });
          },
          modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
        });
        checkout.on("payment.failed", (response) =>
          reject(new Error(friendlyPaymentError(response.error?.description))),
        );
        checkout.open();
      });
    },
    onSuccess: () => refresh(),
    onError: (error) => {
      if (error.message !== "Payment cancelled") toast.error(error.message);
    },
  });

  const data = overview.data;
  const rupees = Number(amount);
  const amountValid =
    Number.isFinite(rupees) && rupees >= MIN_TOPUP_RUPEES && rupees <= MAX_TOPUP_RUPEES;
  const rate = data?.ratePerMinPaise ?? PAYG_RATE_PER_MIN_PAISE;
  const minutesFromTopup = amountValid ? Math.floor((rupees * 100) / rate) : 0;
  const balanceCredits = data ? Math.floor(data.balancePaise / 100) : 0;
  const spentCredits = data ? Math.floor(data.last30Days.spentPaise / 100) : 0;
  const totalPool = Math.max(1, balanceCredits + spentCredits);
  const availablePct = Math.min(100, Math.round((balanceCredits / totalPool) * 100));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription"
        description="Prepaid call credits. 1 credit = Rs 1. Each started call minute is deducted when the call ends."
      >
        <Button variant="outline" size="sm" asChild>
          <Link to="/credit-usage">
            <History className="size-3.5" /> Credit usage
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link to="/pricing">
            <Receipt className="size-3.5" /> Pricing
          </Link>
        </Button>
      </PageHeader>

      <div className="flex gap-6 border-b border-black/[0.08]">
        {(
          [
            ["agents", "Yulabs Agents"],
            ["studio", "Yulabs Studio"],
            ["api", "Yulabs API"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSurface(id)}
            className={cn(
              "border-b-2 pb-2.5 text-sm font-medium transition",
              surface === id ? "border-[#0a0a0a] text-[#0a0a0a]" : "border-transparent text-[#5c5c5c] hover:text-black",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {data && !data.paymentsConfigured && (
        <Alert>
          <AlertTitle>Payments are not switched on yet</AlertTitle>
          <AlertDescription>
            Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (and RAZORPAY_WEBHOOK_SECRET) to the server
            environment, then reload.
          </AlertDescription>
        </Alert>
      )}
      {data && data.billingEnabled && data.balancePaise < data.ratePerMinPaise * 10 && (
        <Alert variant="destructive">
          <AlertTitle>
            {data.balancePaise < data.ratePerMinPaise ? "Out of credits" : "Credits running low"}
          </AlertTitle>
          <AlertDescription>
            {data.balancePaise < data.ratePerMinPaise
              ? "New calls and campaigns are paused until you top up."
              : "Less than 10 minutes of calling left. Top up to avoid interruptions."}
          </AlertDescription>
        </Alert>
      )}

      {/* Credits & current plan summary cards */}
      {overview.isLoading ? (
        <p className="text-sm text-[#5c5c5c]">Loading billing…</p>
      ) : overview.error ? (
        <p className="text-sm text-destructive">{overview.error.message}</p>
      ) : (
        data && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-black/10 bg-[#ecece8] p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#26251e]">Credits available</span>
                <span className="font-semibold tabular-nums text-[#0a0a0a]">
                  {balanceCredits.toLocaleString("en-IN")} credits ({formatRupees(data.balancePaise)})
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/10">
                <div
                  className="h-full rounded-full bg-[#0a0a0a] transition-all"
                  style={{ width: `${availablePct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[#5c5c5c]">
                {data.canManage
                  ? `Spent last 30 days: ${formatRupees(data.last30Days.spentPaise)} (${data.last30Days.minutes.toLocaleString("en-IN")} min)`
                  : data.billingEnabled
                    ? "Prepaid billing is enabled"
                    : "Pay as you go"}
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-black/10 bg-[#ecece8] p-5">
              <div>
                <p className="text-sm font-medium text-[#0a0a0a]">
                  You&apos;re currently on {getPlan(data.plan).name} plan
                </p>
                <p className="mt-1 text-xs text-[#5c5c5c]">
                  Rate: {formatRupees(data.ratePerMinPaise)} / call minute
                  {data.periodEnd
                    ? ` · Renews ${new Date(data.periodEnd).toLocaleDateString("en-IN")}`
                    : ""}
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/credit-usage">Ledger</Link>
              </Button>
            </div>
          </div>
        )
      )}

      {/* Monthly / Yearly toggle + Plan grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-[10px] border border-black/10 bg-[#ecece8] p-1 text-xs">
            <button
              type="button"
              onClick={() => setYearly(false)}
              className={cn(
                "rounded-[8px] px-3 py-1.5 font-medium transition",
                !yearly ? "bg-[#f7f7f4] text-[#0a0a0a] shadow-soft" : "text-[#5c5c5c]",
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setYearly(true)}
              className={cn(
                "rounded-[8px] px-3 py-1.5 font-medium transition",
                yearly ? "bg-[#f7f7f4] text-[#0a0a0a] shadow-soft" : "text-[#5c5c5c]",
              )}
            >
              Yearly (save 2 months)
            </button>
          </div>
          <Button variant="outline" size="sm" className="rounded-full" asChild>
            <Link to="/pricing">Talk to Sales</Link>
          </Button>
        </div>

        <PlanGrid
          currentPlan={data?.plan}
          yearly={yearly}
          busy={pay.isPending || !data || !data.paymentsConfigured || !data.canManage}
          onChoose={(plan) =>
            pay.mutate(
              plan.pricePaise
                ? { purpose: "plan", plan: plan.id }
                : { purpose: "topup", rupees: Math.max(MIN_TOPUP_RUPEES, rupees || 500) },
            )
          }
        />
      </div>

      {preselected && data?.canManage && data.paymentsConfigured && data.plan !== preselected && (
        <Alert>
          <AlertTitle>You chose the {getPlan(preselected).name} plan</AlertTitle>
          <AlertDescription className="mt-2 flex flex-wrap items-center gap-3">
            <span>
              {formatRupees(getPlan(preselected).pricePaise)} per month, added as{" "}
              {formatRupees(getPlan(preselected).creditsPaise)} of call credits at{" "}
              {formatRupees(getPlan(preselected).ratePerMinPaise)} per minute.
            </span>
            <Button
              size="sm"
              disabled={pay.isPending}
              onClick={() => pay.mutate({ purpose: "plan", plan: preselected })}
            >
              {pay.isPending
                ? "Opening payment…"
                : `Pay ${formatRupees(getPlan(preselected).pricePaise)}`}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {data && !data.canManage && (
        <Alert>
          <AlertTitle>Only owners and admins can buy credits or plans</AlertTitle>
          <AlertDescription>
            Ask the owner of this workspace to upgrade, or switch to a workspace you own.
          </AlertDescription>
        </Alert>
      )}

      {/* Pay as you go top-up */}
      <section className="rounded-2xl border border-black/10 bg-white p-5" aria-labelledby="topup-title">
        <div className="flex items-center gap-2">
          <Wallet className="size-4 text-[#0a0a0a]" />
          <h2 id="topup-title" className="text-base font-semibold text-[#0a0a0a]">
            Pay as you go top-up
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#5c5c5c]">
          Add any amount from Rs {MIN_TOPUP_RUPEES}. Credits never expire.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={Number(amount) === value ? "default" : "outline"}
              onClick={() => setAmount(String(value))}
            >
              {formatRupees(value * 100)}
            </Button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="topup-amount" className="text-xs">Amount (Rs)</Label>
            <Input
              id="topup-amount"
              type="number"
              inputMode="decimal"
              min={MIN_TOPUP_RUPEES}
              step="1"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="h-9 w-44 rounded-[10px] border-black/10"
            />
          </div>
          <Button
            disabled={!amountValid || pay.isPending || !data?.paymentsConfigured || !data?.canManage}
            onClick={() => pay.mutate({ purpose: "topup", rupees })}
          >
            <Coins className="size-4" />{" "}
            {pay.isPending
              ? "Opening payment…"
              : `Pay ${amountValid ? formatRupees(Math.round(rupees * 100)) : ""}`}
          </Button>
        </div>
        <p className="mt-2 text-xs text-[#5c5c5c]">
          {amountValid
            ? `About ${minutesFromTopup.toLocaleString("en-IN")} call minutes at ${formatRupees(rate)} per minute.`
            : `Enter an amount between Rs ${MIN_TOPUP_RUPEES} and Rs ${MAX_TOPUP_RUPEES.toLocaleString("en-IN")}.`}
        </p>
        {data && !data.canManage && (
          <p className="mt-2 text-xs text-[#5c5c5c]">Only owners and admins can add credits.</p>
        )}
      </section>
    </div>
  );
}
