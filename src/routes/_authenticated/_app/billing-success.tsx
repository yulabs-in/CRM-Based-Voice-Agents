import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaymentReceiptCelebration } from "@/components/ui/payment-receipt";
import { ErrorState } from "@/components/app/ErrorState";
import { useOrg } from "@/lib/org";
import { pageHead } from "@/lib/seo";
import { getOrderReceipt } from "@/lib/billing.functions";
import { formatRupees, getPlan } from "@/lib/pricing";

export const Route = createFileRoute("/_authenticated/_app/billing-success")({
  head: () => pageHead("Payment received", "Your credits have been added."),
  validateSearch: (search: Record<string, unknown>) => ({ order: String(search.order ?? "") }),
  component: BillingSuccessPage,
});

const REDIRECT_SECONDS = 10;

function BillingSuccessPage() {
  const { order } = Route.useSearch();
  const { org } = useOrg();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const receiptFn = useServerFn(getOrderReceipt);
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);

  const receipt = useQuery({
    queryKey: ["order-receipt", org.id, order],
    queryFn: () => receiptFn({ data: { organizationId: org.id, razorpayOrderId: order } }),
    enabled: Boolean(order),
    // Keep checking until the credits land (the webhook can arrive a moment after checkout).
    refetchInterval: (query) => (query.state.data?.status === "paid" ? false : 3000),
  });

  const paid = receipt.data?.status === "paid";

  useEffect(() => {
    if (!paid) return;
    void queryClient.invalidateQueries({ queryKey: ["billing", org.id] });
    const timer = setInterval(() => setSeconds((current) => current - 1), 1000);
    return () => clearInterval(timer);
  }, [paid, queryClient, org.id]);

  useEffect(() => {
    if (paid && seconds <= 0) void navigate({ to: "/billing" });
  }, [paid, seconds, navigate]);

  if (!order) return <ErrorState error="No payment was specified." />;
  if (receipt.error)
    return <ErrorState error={receipt.error} onRetry={() => void receipt.refetch()} />;

  const data = receipt.data;
  const plan = data?.planId ? getPlan(data.planId) : null;

  return (
    <div className="mx-auto max-w-lg py-10">
      <div className="rounded-2xl border bg-card p-8 text-center shadow-soft">
        {paid && data ? (
          <>
            <PaymentReceiptCelebration
              title="Payment successful"
              subtitle={
                plan ? `${plan.name} plan activated.` : "Your credits have been added to your workspace."
              }
              receiptNo={order.slice(-8).toUpperCase()}
              customer={org.name}
              dateLabel={new Date().toLocaleDateString("en-IN")}
              itemLabel={plan ? `${plan.name} plan` : "Credits top-up"}
              amountLabel={formatRupees(data.amountPaise)}
              fields={[
                { label: "Credits added", value: `+${formatRupees(data.creditsPaise)}`, accent: true },
                { label: "New balance", value: formatRupees(data.balancePaise) },
                { label: "Rate / min", value: formatRupees(data.ratePerMinPaise) },
                ...(data.periodEnd
                  ? [{ label: "Period ends", value: new Date(data.periodEnd).toLocaleDateString("en-IN") }]
                  : []),
              ]}
            />
            <p className="mt-6 text-xs text-muted-foreground" role="status">
              Taking you to Credits &amp; Billing in {Math.max(seconds, 0)}s.
            </p>
            <div className="mt-3 flex justify-center gap-2">
              <Button variant="hero" asChild>
                <Link to="/billing">View credits now</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/credit-usage">Credit usage</Link>
              </Button>
            </div>
          </>
        ) : data?.status === "failed" ? (
          <>
            <h1 className="text-2xl font-bold">Payment failed</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              No credits were added. Any money taken is refunded by your bank.
            </p>
            <Button className="mt-5" variant="hero" asChild>
              <Link to="/billing">Try again</Link>
            </Button>
          </>
        ) : (
          <>
            {receipt.isLoading ? (
              <Loader2 className="mx-auto size-12 animate-spin text-primary" aria-hidden="true" />
            ) : (
              <Clock className="mx-auto size-12 text-primary" aria-hidden="true" />
            )}
            <h1 className="mt-4 text-xl font-bold">Confirming your payment…</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              This usually takes a few seconds. You can leave this page; credits are added
              automatically.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
