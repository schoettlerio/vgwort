import Link from "next/link";

import { PRICING_FEATURES, PRICING_PLANS } from "@/lib/pricing";
import { VAT_RATE } from "@/lib/billing/plans";

interface PricingSectionProps {
  compact?: boolean;
  /** Off on /preise, where the page already provides the heading. */
  showHeading?: boolean;
}

/** Rows shown on the compact landing-page variant. */
const COMPACT_FEATURE_IDS = ["texts", "sites", "auto-report", "api", "webhooks"];

export function PricingSection({
  compact = false,
  showHeading = true,
}: PricingSectionProps) {
  const features = compact
    ? PRICING_FEATURES.filter((f) => COMPACT_FEATURE_IDS.includes(f.id))
    : PRICING_FEATURES;

  return (
    <section id="preise" className="mx-auto max-w-6xl px-4 py-16">
      {showHeading && (
        <div className="mb-10 text-center">
          <h2 className="mb-3 text-2xl font-bold text-slate-900">Preise</h2>
          <p className="mx-auto max-w-2xl text-slate-600">
            Der Preis richtet sich danach, wie viele Texte du meldest. Kostenlos
            anfangen, wachsen wenn es sich lohnt.
          </p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {PRICING_PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`flex flex-col rounded-xl border bg-white p-6 shadow-sm ${
              plan.highlighted
                ? "border-teal-600 ring-2 ring-teal-600"
                : "border-slate-200"
            }`}
          >
            {plan.highlighted && (
              <span className="mb-3 self-start rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-medium text-white">
                Empfohlen
              </span>
            )}
            <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
            <p className="mt-1 text-sm text-slate-600">{plan.description}</p>

            <div className="mt-4">
              <span className="text-3xl font-bold text-slate-900">
                {plan.yearlyPrice}
              </span>
              <span className="ml-2 text-sm text-slate-500">
                {plan.priceNote}
              </span>
              {plan.savingNote && (
                <p className="mt-1 text-xs text-slate-500">
                  oder {plan.monthlyPrice} monatlich
                </p>
              )}
            </div>

            <ul className="mt-6 flex-1 space-y-2 text-sm">
              {features.map((feature) => (
                <li key={feature.id} className="flex justify-between gap-2">
                  <span className="text-slate-600">{feature.label}</span>
                  <span className="font-medium text-slate-900">
                    {feature.values[plan.id]}
                  </span>
                </li>
              ))}
            </ul>

            <Link
              href="/register"
              className={`mt-6 block rounded-full px-4 py-2.5 text-center text-sm font-medium ${
                plan.highlighted
                  ? "bg-teal-700 text-white hover:bg-teal-800"
                  : "border border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-6 text-center text-xs text-slate-500">
        Endpreise inklusive {Math.round(VAT_RATE * 100)} % USt. Monatlich oder
        jährlich zahlbar, jederzeit kündbar.
      </p>

      {compact && (
        <p className="mt-6 text-center text-sm">
          <Link href="/preise" className="text-teal-700 hover:underline">
            Alle Details und FAQ →
          </Link>
        </p>
      )}
    </section>
  );
}
