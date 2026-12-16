import { useEffect, useState } from "react";
import { AppState, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Coins, CreditCard, History, Layers } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { isAdmin, useOrg } from "@/lib/org";
import { callMobileBridge } from "@/lib/api";
import { RAZORPAY_CHECKOUT_SCRIPT_URL, RAZORPAY_KEY_ID } from "@/lib/config";
import { fetchOrgWalletSummary } from "@/lib/wallet";
import { useResponsiveLayout } from "@/theme/responsive";
import { PLANS, formatRupees, topupAmountToPaise, type Plan } from "@/lib/pricing";
import { shortDateTime } from "@/lib/format";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import {
  ActionButton,
  AppScreen,
  Card,
  InputField,
  ScreenHeader,
  SkeletonBox,
  StatusBadge,
  triggerHaptic,
  NavRow,
  EmptyState,
} from "@/components/ui/Primitives";
import { PaymentReceiptCelebration } from "@/components/motion/PaymentReceipt";

type CheckoutOrder = {
  orderId: string;
  amountPaise: number;
  creditsPaise: number;
  currency: string;
  keyId: string;
  checkoutUrl: string;
};

type LedgerTx = {
  id: string;
  kind: string;
  amount_paise: number;
  description: string | null;
  created_at: string;
};

type WebRazorpayInstance = {
  open: () => void;
  on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void;
};

function loadRazorpayWebScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Web only"));
  const w = window as unknown as {
    Razorpay?: new (o: Record<string, unknown>) => WebRazorpayInstance;
  };
  if (w.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay checkout script."));
    document.body.appendChild(script);
  });
}

export type BillingSection = "overview" | "plans" | "history";

const SECTION_HEADER: Record<BillingSection, { title: string; subtitle: string }> = {
  overview: { title: "Credits & Billing", subtitle: "Wallet balance and top-ups via Razorpay." },
  plans: { title: "Plans", subtitle: "Pick a monthly plan. Pay with UPI, cards or netbanking." },
  history: { title: "Billing history", subtitle: "Every top-up, plan payment and call charge." },
};

export function BillingView({ section }: { section: BillingSection }) {
  const { planColumns, gridItemPercent } = useResponsiveLayout();
  const { org, role, email } = useOrg();
  const qc = useQueryClient();
  const canManageBilling = isAdmin(role);

  const [topupRupees, setTopupRupees] = useState("1000");
  const [receipt, setReceipt] = useState<{ title: string; amount: string; ref: string } | null>(
    null,
  );
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    label: string;
    amountPaise: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const overview = useQuery({
    queryKey: ["mobile-billing", org.id, section === "history" ? "full" : "recent"],
    queryFn: async () => {
      const [wallet, ledgerRes] = await Promise.all([
        fetchOrgWalletSummary(org.id, org.plan ?? "payg", org.wallet_balance_paise ?? 0),
        supabase
          .from("credit_transactions")
          .select("id, kind, amount_paise, description, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(section === "history" ? 100 : 3),
      ]);
      return {
        ...wallet,
        transactions: (ledgerRes.data ?? []) as LedgerTx[],
      };
    },
  });

  function refreshWallets() {
    void qc.invalidateQueries({ queryKey: ["mobile-billing", org.id] });
    void qc.invalidateQueries({ queryKey: ["mobile-wallet-summary", org.id] });
  }

  // Detect return from external Razorpay checkout via deep link or app foregrounding
  useEffect(() => {
    const linkSub = Linking.addEventListener("url", ({ url }) => {
      if (url.includes("paid_order=")) {
        triggerHaptic("success");
        const orderMatch = url.match(/paid_order=([^&]+)/);
        const orderId = orderMatch
          ? decodeURIComponent(orderMatch[1]!)
          : (pendingOrder?.orderId ?? "RAZORPAY");
        setReceipt({
          title: "Payment confirmed",
          amount: pendingOrder ? formatRupees(pendingOrder.amountPaise) : "Credited",
          ref: orderId,
        });
        setPendingOrder(null);
        refreshWallets();
      }
    });

    const appSub = AppState.addEventListener("change", (next) => {
      if (next === "active" && pendingOrder) {
        void supabase
          .from("payment_orders")
          .select("status, amount_paise")
          .eq("razorpay_order_id", pendingOrder.orderId)
          .maybeSingle()
          .then(({ data }) => {
            if (data?.status === "paid") {
              triggerHaptic("success");
              setReceipt({
                title: `${pendingOrder.label} confirmed`,
                amount: formatRupees(Number(data.amount_paise ?? pendingOrder.amountPaise)),
                ref: pendingOrder.orderId,
              });
              setPendingOrder(null);
              refreshWallets();
            }
          });
      }
    });

    return () => {
      linkSub.remove();
      appSub.remove();
    };
  }, [pendingOrder, org.id]);

  const payMutation = useMutation({
    mutationFn: async (
      input:
        | { purpose: "topup"; rupees: number; label: string }
        | { purpose: "plan"; plan: Plan["id"]; label: string },
    ) => {
      setError(null);
      if (!canManageBilling) {
        throw new Error("Only organization owners or admins can complete payments.");
      }
      if (input.purpose === "topup") topupAmountToPaise(input.rupees);

      const order = await callMobileBridge<CheckoutOrder>("create_checkout_order", {
        organizationId: org.id,
        ...(input.purpose === "topup"
          ? { purpose: "topup", rupees: input.rupees }
          : { purpose: "plan", plan: input.plan }),
      });

      if (Platform.OS === "web") {
        await loadRazorpayWebScript();
        const w = window as unknown as {
          Razorpay: new (o: Record<string, unknown>) => WebRazorpayInstance;
        };
        await new Promise<void>((resolve, reject) => {
          const checkout = new w.Razorpay({
            key: order.keyId || RAZORPAY_KEY_ID,
            order_id: order.orderId,
            amount: order.amountPaise,
            currency: order.currency,
            name: "Yulabs CRM",
            description: input.label,
            prefill: { email },
            theme: { color: "#0a0a0a" },
            handler: (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              callMobileBridge("confirm_checkout_payment", {
                organizationId: org.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              })
                .then(() => {
                  triggerHaptic("success");
                  setReceipt({
                    title: `${input.label} successful`,
                    amount: formatRupees(order.amountPaise),
                    ref: response.razorpay_payment_id,
                  });
                  refreshWallets();
                  resolve();
                })
                .catch((err) => reject(err));
            },
            modal: { ondismiss: () => reject(new Error("Checkout cancelled.")) },
          });
          checkout.on("payment.failed", (evt) =>
            reject(new Error(evt.error?.description ?? "Payment failed. No amount charged.")),
          );
          checkout.open();
        });
        return;
      }

      setPendingOrder({
        orderId: order.orderId,
        label: input.label,
        amountPaise: order.amountPaise,
      });
      await Linking.openURL(order.checkoutUrl);
    },
    onError: (e) => {
      setError(e instanceof Error ? e.message : "Could not start Razorpay checkout");
    },
  });

  return (
    <AppScreen refreshing={overview.isRefetching} onRefresh={() => void overview.refetch()}>
      <ScreenHeader
        title={SECTION_HEADER[section].title}
        subtitle={SECTION_HEADER[section].subtitle}
        showBack
      />

      {receipt ? (
        <PaymentReceiptCelebration
          title={receipt.title}
          amountText={receipt.amount}
          reference={receipt.ref}
        />
      ) : null}

      {section === "overview" ? (
        <>
          {overview.isLoading ? (
            <SkeletonBox height={105} />
          ) : overview.data ? (
            <Card style={{ gap: 8 }}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Coins size={18} color={COLORS.foreground} />
                  <Text style={styles.label}>Wallet balance</Text>
                </View>
                <StatusBadge value={overview.data.plan} />
              </View>
              <View style={styles.balanceRow}>
                <Text style={styles.balance}>{formatRupees(overview.data.balancePaise)}</Text>
                <View style={styles.countChip}>
                  <Text style={styles.countChipText}>
                    {overview.data.creditsCount.toLocaleString("en-IN")} credits
                  </Text>
                </View>
              </View>
              <Text style={styles.meta}>
                ~{overview.data.talkMinutesCount.toLocaleString("en-IN")} min AI talk time · Rate{" "}
                {formatRupees(overview.data.ratePerMinPaise)}/min
              </Text>
            </Card>
          ) : null}

          <Card style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Top up credits (INR)</Text>
              <View style={styles.razorpayPill}>
                <CreditCard size={12} color={COLORS.foreground} />
                <Text style={styles.razorpayText}>Razorpay</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {["500", "1000", "5000"].map((amt) => (
                <Pressable
                  key={amt}
                  onPress={() => {
                    triggerHaptic();
                    setTopupRupees(amt);
                  }}
                  style={[styles.amtChip, topupRupees === amt && styles.amtChipActive]}
                >
                  <Text
                    style={[
                      styles.amtText,
                      topupRupees === amt && { color: COLORS.primaryForeground },
                    ]}
                  >
                    Rs {amt}
                  </Text>
                </Pressable>
              ))}
            </View>
            <InputField
              label="Custom amount (Rs)"
              value={topupRupees}
              onChangeText={setTopupRupees}
              keyboardType="numeric"
            />
            {error ? <Text style={styles.err}>{error}</Text> : null}
            <ActionButton
              label={
                payMutation.isPending
                  ? "Opening Razorpay…"
                  : `Pay ${topupRupees ? `Rs ${topupRupees}` : "INR"} with Razorpay`
              }
              loading={payMutation.isPending}
              onPress={() => {
                try {
                  const rupees = Number(topupRupees);
                  topupAmountToPaise(rupees);
                  payMutation.mutate({
                    purpose: "topup",
                    rupees,
                    label: "Call credits top-up",
                  });
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Invalid amount");
                }
              }}
            />
            {pendingOrder ? (
              <ActionButton
                label="Verify completed payment"
                variant="outline"
                onPress={() => refreshWallets()}
              />
            ) : null}
          </Card>

          <Card style={{ paddingVertical: 4 }}>
            <NavRow
              icon={Layers}
              title="Plans"
              desc="Starter, Growth and Scale monthly plans"
              value={overview.data?.plan ? String(overview.data.plan) : undefined}
              href="/(app)/billing/plans"
            />
            <NavRow
              icon={History}
              title="Billing history"
              desc="Top-ups, plan payments and call charges"
              href="/(app)/billing/history"
              last
            />
          </Card>
          {overview.data?.transactions.length ? (
            <Card style={{ gap: 10 }}>
              <Text style={styles.cardTitle}>Recent activity</Text>
              {overview.data.transactions.map((tx) => (
                <View key={tx.id} style={styles.txRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txDesc}>{tx.description || tx.kind}</Text>
                    <Text style={styles.meta}>{shortDateTime(tx.created_at)}</Text>
                  </View>
                  <Text
                    style={[
                      styles.txAmt,
                      { color: tx.amount_paise >= 0 ? COLORS.success : COLORS.foreground },
                    ]}
                  >
                    {tx.amount_paise >= 0 ? "+" : ""}
                    {formatRupees(tx.amount_paise)}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      ) : null}

      {section === "plans" ? (
        <>
          {error ? <Text style={styles.err}>{error}</Text> : null}
          <View style={planColumns > 1 ? styles.gridRow : undefined}>
            {PLANS.filter((p) => p.id !== "payg").map((plan) => (
              <Card
                key={plan.id}
                style={[
                  { gap: 8 },
                  planColumns > 1 && { width: gridItemPercent(planColumns, 12) },
                  plan.highlight && { borderWidth: 2, borderColor: COLORS.primary },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{plan.name}</Text>
                  <Text style={styles.cardTitle}>{formatRupees(plan.pricePaise)}</Text>
                </View>
                <Text style={styles.meta}>{plan.tagline}</Text>
                {plan.features.map((f) => (
                  <View key={f} style={styles.featRow}>
                    <Check size={14} color={COLORS.success} />
                    <Text style={styles.featText}>{f}</Text>
                  </View>
                ))}
                <ActionButton
                  label={`Pay & Activate ${plan.name}`}
                  variant={plan.highlight ? "primary" : "outline"}
                  disabled={payMutation.isPending}
                  onPress={() =>
                    payMutation.mutate({
                      purpose: "plan",
                      plan: plan.id,
                      label: `${plan.name} plan`,
                    })
                  }
                  style={{ marginTop: 4 }}
                />
              </Card>
            ))}
          </View>
        </>
      ) : null}

      {section === "history" ? (
        overview.isLoading ? (
          <SkeletonBox height={200} />
        ) : overview.data?.transactions.length ? (
          <Card style={{ gap: 10 }}>
            <Text style={styles.cardTitle}>All activity</Text>
            {overview.data.transactions.map((tx) => (
              <View key={tx.id} style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txDesc}>{tx.description || tx.kind}</Text>
                  <Text style={styles.meta}>{shortDateTime(tx.created_at)}</Text>
                </View>
                <Text
                  style={[
                    styles.txAmt,
                    { color: tx.amount_paise >= 0 ? COLORS.success : COLORS.foreground },
                  ]}
                >
                  {tx.amount_paise >= 0 ? "+" : ""}
                  {formatRupees(tx.amount_paise)}
                </Text>
              </View>
            ))}
          </Card>
        ) : (
          <EmptyState
            title="No billing activity yet"
            description="Top-ups, plan payments and call charges will show here."
          />
        )
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  gridRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, alignItems: "stretch" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  label: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.mutedForeground },
  balanceRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  balance: { fontFamily: FONTS.sansBold, fontSize: 30, color: COLORS.foreground },
  countChip: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  countChipText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.foreground },
  cardTitle: { fontFamily: FONTS.sansBold, fontSize: 16, color: COLORS.foreground },
  razorpayPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
  },
  razorpayText: { fontFamily: FONTS.sansSemiBold, fontSize: 11.5, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground },
  amtChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
  },
  amtChipActive: { backgroundColor: COLORS.primary },
  amtText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.foreground },
  err: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.destructive },
  featRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  featText: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.foreground },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  txDesc: { fontFamily: FONTS.sansMedium, fontSize: 13.5, color: COLORS.foreground },
  txAmt: { fontFamily: FONTS.sansBold, fontSize: 13.5 },
});
