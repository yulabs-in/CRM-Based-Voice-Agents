import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatRupees, PLANS, type Plan, type PlanId } from "@/lib/pricing";

export function PlanCard({
  plan,
  current,
  busy,
  onChoose,
  ctaLabel,
  yearly,
}: {
  plan: Plan;
  current?: boolean;
  busy?: boolean;
  onChoose?: (plan: Plan) => void;
  ctaLabel?: string;
  yearly?: boolean;
}) {
  const isPopular = Boolean(plan.highlight);
  const displayPrice =
    plan.pricePaise > 0
      ? yearly
        ? Math.round((plan.pricePaise * 10) / 12)
        : plan.pricePaise
      : 0;

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border p-5 transition",
        isPopular
          ? "border-[#0a0a0a] bg-[#0a0a0a] text-white shadow-float"
          : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#ecece8]/60 text-[#0a0a0a]",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-medium">{plan.name}</h3>
        {isPopular && (
          <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white">
            Recommended
          </span>
        )}
      </div>
      <p className={cn("mt-1 text-[13px]", isPopular ? "text-white/75" : "text-[#5c5c5c]")}>
        {plan.tagline}
      </p>

      <div className="mt-5">
        <p className="font-display text-3xl font-medium tracking-tight">
          {displayPrice ? formatRupees(displayPrice) : "Any amount"}
          {displayPrice > 0 && (
            <span className={cn("text-sm font-normal", isPopular ? "text-white/70" : "text-[#5c5c5c]")}>
              {" "}
              / mo
            </span>
          )}
        </p>
        <p className={cn("mt-1 font-mono text-xs", isPopular ? "text-white/85" : "text-[#26251e]")}>
          {formatRupees(plan.ratePerMinPaise)} / min
          {yearly && plan.pricePaise > 0 ? " · yearly" : ""}
        </p>
      </div>

      {onChoose && (
        <Button
          className={cn(
            "mt-5 w-full rounded-full",
            isPopular
              ? "bg-white text-[#0a0a0a] hover:bg-[#ecece8]"
              : "bg-[#0a0a0a] text-white hover:bg-[#26251e]",
          )}
          disabled={busy || current}
          onClick={() => onChoose(plan)}
        >
          {current
            ? "Current plan"
            : (ctaLabel ?? (plan.pricePaise ? `Choose ${plan.name}` : "Top up credits"))}
        </Button>
      )}

      <div
        className={cn(
          "mt-5 border-t pt-4",
          isPopular ? "border-white/15" : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)]",
        )}
      >
        <ul className="space-y-2.5 text-[13px]">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className={cn("mt-0.5 size-3.5 shrink-0", isPopular ? "text-white" : "text-[#0a0a0a]")} />
              <span className={isPopular ? "text-white/90" : "text-[#5c5c5c]"}>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function PlanGrid({
  currentPlan,
  busy,
  onChoose,
  hidePayg,
  yearly,
}: {
  currentPlan?: PlanId;
  busy?: boolean;
  onChoose?: (plan: Plan) => void;
  hidePayg?: boolean;
  yearly?: boolean;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {PLANS.filter((plan) => !(hidePayg && plan.id === "payg")).map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          current={currentPlan === plan.id && plan.id !== "payg"}
          busy={busy}
          onChoose={onChoose}
          yearly={yearly}
        />
      ))}
    </div>
  );
}
