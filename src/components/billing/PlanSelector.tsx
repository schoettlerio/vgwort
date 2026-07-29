"use client";

import { useState } from "react";

import { Button } from "@/components/ui";
import {
  formatEuro,
  formatLimit,
  netCents,
  PAID_PLAN_ORDER,
  PLANS,
  PLAN_ORDER,
  VAT_ENABLED,
  VAT_RATE,
  yearlySavingCents,
  type BillingInterval,
  type PlanId,
} from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

export function PlanSelector({
  currentPlan,
  billingConfigured,
}: {
  currentPlan: PlanId;
  billingConfigured: boolean;
}) {
  const [interval, setInterval] = useState<BillingInterval>("year");
  const [pending, setPending] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(planId: PlanId) {
    setPending(planId);
    setError(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, interval }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout fehlgeschlagen");
      window.location.assign(data.url);
    } catch (err) {
      setError((err as Error).message);
      setPending(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-center gap-2">
        <IntervalButton
          active={interval === "year"}
          onClick={() => setInterval("year")}
        >
          Jährlich
        </IntervalButton>
        <IntervalButton
          active={interval === "month"}
          onClick={() => setInterval("month")}
        >
          Monatlich
        </IntervalButton>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {!billingConfigured && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Stripe ist noch nicht vollständig konfiguriert. Die Tarife werden
          angezeigt, der Kauf ist aber erst nach Hinterlegen der Preis-IDs
          möglich.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-4">
        {PLAN_ORDER.map((planId) => {
          const plan = PLANS[planId];
          const gross = plan.grossCents[interval];
          const isCurrent = planId === currentPlan;
          const saving = yearlySavingCents(plan);

          return (
            <div
              key={planId}
              className={cn(
                "flex flex-col rounded-xl border bg-white p-5 shadow-sm",
                plan.highlighted
                  ? "border-teal-600 ring-1 ring-teal-600"
                  : "border-slate-200",
              )}
            >
              <div className="mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{plan.name}</h3>
                  {isCurrent && (
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-800">
                      Aktuell
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{plan.tagline}</p>
              </div>

              <div className="mb-4">
                <p className="text-3xl font-bold">{formatEuro(gross)}</p>
                <p className="text-xs text-slate-500">
                  {gross === 0
                    ? "dauerhaft kostenlos"
                    : interval === "year"
                      ? "pro Jahr"
                      : "pro Monat"}
                </p>
                {VAT_ENABLED && gross > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    entspricht {formatEuro(netCents(gross))} netto zzgl.{" "}
                    {Math.round(VAT_RATE * 100)} % USt.
                  </p>
                )}
                {interval === "year" && saving > 0 && (
                  <p className="mt-1 text-xs font-medium text-teal-700">
                    {formatEuro(saving)} günstiger als monatlich
                  </p>
                )}
              </div>

              <ul className="mb-5 flex-1 space-y-1.5 text-sm text-slate-700">
                <Feature>{formatLimit(plan.limits.maxTexts)} Texte</Feature>
                <Feature>{formatLimit(plan.limits.maxSites)} Site(s)</Feature>
                <Feature enabled={plan.limits.autoReport}>
                  Automatische Meldung
                </Feature>
                <Feature enabled={plan.limits.emailNotifications}>
                  E-Mail-Benachrichtigungen
                </Feature>
                <Feature enabled={plan.limits.csvImport}>CSV-Import</Feature>
                <Feature enabled={plan.limits.publicApi}>REST-API</Feature>
                <Feature enabled={plan.limits.webhooks}>Webhooks</Feature>
                <Feature>Support: {plan.support}</Feature>
              </ul>

              {planId === "free" ? (
                <Button variant="secondary" disabled>
                  {isCurrent ? "Dein Tarif" : "Basis"}
                </Button>
              ) : (
                <Button
                  onClick={() => startCheckout(planId)}
                  disabled={
                    isCurrent ||
                    pending !== null ||
                    !billingConfigured ||
                    !PAID_PLAN_ORDER.includes(planId)
                  }
                  variant={plan.highlighted ? "primary" : "secondary"}
                >
                  {isCurrent
                    ? "Dein Tarif"
                    : pending === planId
                      ? "Weiterleitung …"
                      : "Auswählen"}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Alle Preise sind Endpreise inklusive {Math.round(VAT_RATE * 100)} %
        Umsatzsteuer. Die Abrechnung läuft über Stripe. Monatliche Abos sind
        monatlich kündbar, Jahresabos zum Ende der Laufzeit.
      </p>
    </div>
  );
}

function IntervalButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-4 py-1.5 text-sm font-medium transition",
        active
          ? "bg-teal-700 text-white"
          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      {children}
    </button>
  );
}

function Feature({
  enabled = true,
  children,
}: {
  enabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className={cn("flex gap-2", !enabled && "text-slate-400 line-through")}>
      <span aria-hidden>{enabled ? "✓" : "–"}</span>
      <span>{children}</span>
    </li>
  );
}
