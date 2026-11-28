import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRupees, PLANS, type Plan, type PlanId } from "@/lib/pricing";

export function PlanCard({
  plan,
  current,
  busy,
  onChoose,
  ctaLabel,
}: {
  plan: Plan;
  current?: boolean;
  busy?: boolean;
  onChoose?: (plan: Plan) => void;
  ctaLabel?: string;
}) {
  return (
    <div
      className={`flex flex-col rounded-2xl border bg-card p-5 ${plan.highlight ? "border-primary shadow-lg ring-1 ring-primary/30" : ""}`}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">{plan.name}</h3>
        {plan.highlight && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
            Most popular
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
      <p className="mt-4 text-3xl font-bold tracking-tight">
        {plan.pricePaise ? formatRupees(plan.pricePaise) : "Any amount"}
        <span className="text-sm font-normal text-muted-foreground">
          {plan.pricePaise ? " / month" : ""}
        </span>
      </p>
      <p className="mt-1 text-sm font-medium text-primary">
        {formatRupees(plan.ratePerMinPaise)} per call minute
      </p>
      <ul className="mt-4 flex-1 space-y-2 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" /> <span>{feature}</span>
          </li>
        ))}
      </ul>
      {onChoose && (
        <Button
          className="mt-5"
          variant={plan.highlight ? "hero" : "outline"}
          disabled={busy || current}
          onClick={() => onChoose(plan)}
        >
          {current
            ? "Current plan"
            : (ctaLabel ?? (plan.pricePaise ? `Buy ${plan.name}` : "Top up credits"))}
        </Button>
      )}
    </div>
  );
}

export function PlanGrid({
  currentPlan,
  busy,
  onChoose,
  hidePayg,
}: {
  currentPlan?: PlanId;
  busy?: boolean;
  onChoose?: (plan: Plan) => void;
  hidePayg?: boolean;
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
        />
      ))}
    </div>
  );
}
