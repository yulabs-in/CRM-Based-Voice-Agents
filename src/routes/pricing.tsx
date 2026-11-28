import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicShell, useGoToBilling } from "@/components/app/PublicShell";
import { PlanGrid } from "@/components/app/PlanCards";
import { useSignedIn } from "@/hooks/use-session";
import {
  callCostPaise,
  ENGINE_RATES,
  formatRupees,
  PAYG_RATE_PER_MIN_PAISE,
  PLANS,
  PLATFORM_FEE_PER_MIN_PAISE,
  VOICE_ENGINE_PER_MIN_PAISE,
} from "@/lib/pricing";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — AI voice agents" },
      {
        name: "description",
        content:
          "Starter, Pro and Business plans or pay as you go. Call minutes start at Rs 5 with prepaid credits.",
      },
      { property: "og:title", content: "Pricing — AI voice agents" },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  const [minutes, setMinutes] = useState("1000");
  const count = Math.max(0, Math.floor(Number(minutes) || 0));
  const goToBilling = useGoToBilling();
  const signedIn = useSignedIn();

  return (
    <PublicShell>
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight">Simple, prepaid pricing</h1>
        <p className="mt-3 text-muted-foreground">
          Pick a plan for a lower per-minute rate and bonus credits, or just top up any amount.
          Calls are deducted per started minute.
        </p>
      </div>

      <div className="mt-10">
        <PlanGrid onChoose={(plan) => goToBilling(plan.id === "payg" ? undefined : plan.id)} />
      </div>

      <section className="mt-14 grid gap-6 lg:grid-cols-2" aria-labelledby="per-minute">
        <div className="rounded-2xl border bg-card p-6">
          <h2 id="per-minute" className="text-xl font-bold">
            How a call minute is priced
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>Voice engine (speech recognition, voice, language model, telephony)</dt>
              <dd className="font-medium">{formatRupees(VOICE_ENGINE_PER_MIN_PAISE)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Platform fee (CRM, outcomes, compliance, payments)</dt>
              <dd className="font-medium">{formatRupees(PLATFORM_FEE_PER_MIN_PAISE)}</dd>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <dt>Pay as you go, per minute</dt>
              <dd>{formatRupees(PAYG_RATE_PER_MIN_PAISE)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Pro and Business lower the platform fee to Rs 1.50 and Rs 1.00. Each started minute is
            billed in full; calls that do not connect are free.
          </p>
        </div>
        <div className="rounded-2xl border bg-card p-6">
          <h2 className="text-xl font-bold">Estimate your spend</h2>
          <div className="mt-4 max-w-xs space-y-1.5">
            <Label htmlFor="minutes">Call minutes per month</Label>
            <Input
              id="minutes"
              type="number"
              min={0}
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
            />
          </div>
          <ul className="mt-4 space-y-1 text-sm">
            {PLANS.map((plan) => (
              <li key={plan.id} className="flex justify-between">
                <span>
                  {plan.name} ({formatRupees(plan.ratePerMinPaise)}/min)
                </span>
                <span className="font-semibold tabular-nums">
                  {formatRupees(callCostPaise(count * 60, plan.ratePerMinPaise))}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Estimate of call usage only. Plan prices are paid in advance and become call credits.
          </p>
        </div>
      </section>

      <section className="mt-14" aria-labelledby="engine-rates">
        <h2 id="engine-rates" className="text-2xl font-bold">
          Engine reference rates
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          You are billed per call minute from your credits. These are the underlying rates for each
          capability, listed for transparency (checked 28 Nov 2026).
        </p>
        <div className="mt-5 space-y-6">
          {ENGINE_RATES.map((group) => (
            <div key={group.group} className="overflow-x-auto rounded-2xl border bg-card">
              <table className="w-full text-sm">
                <caption className="border-b px-4 py-3 text-left font-semibold">
                  {group.group}
                </caption>
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Item</th>
                    <th className="px-4 py-2 font-medium">Unit</th>
                    {group.columns.map((column) => (
                      <th key={column} className="px-4 py-2 text-right font-medium">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {group.rows.map((row) => (
                    <tr key={row.item} className="border-t">
                      <td className="px-4 py-2">
                        {row.item}
                        {row.note && (
                          <span className="block text-xs text-muted-foreground">{row.note}</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">{row.unit}</td>
                      {row.prices.map((price, index) => (
                        <td key={index} className="px-4 py-2 text-right tabular-nums">
                          {price}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 text-center">
        <Button variant="hero" size="lg" onClick={() => goToBilling()}>
          {signedIn ? "Go to credits and plans" : "Create an account and top up"}
        </Button>
      </div>
    </PublicShell>
  );
}
