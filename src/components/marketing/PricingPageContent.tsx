import Link from "next/link";

import { PRICING_FAQ, PRICING_FEATURES, PRICING_PLANS } from "@/lib/pricing";

export function PricingComparisonTable() {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            <th className="px-4 py-3 font-semibold text-slate-900">Funktion</th>
            {PRICING_PLANS.map((plan) => (
              <th
                key={plan.id}
                className="px-4 py-3 font-semibold text-slate-900"
              >
                {plan.name}
                <div className="mt-1 text-xs font-normal text-slate-500">
                  {plan.yearlyPrice} · {plan.priceNote}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PRICING_FEATURES.map((feature, index) => (
            <tr
              key={feature.id}
              className={index % 2 === 0 ? "bg-white" : "bg-slate-50/50"}
            >
              <td className="px-4 py-3 text-slate-700">{feature.label}</td>
              {PRICING_PLANS.map((plan) => (
                <td
                  key={plan.id}
                  className="px-4 py-3 font-medium text-slate-900"
                >
                  {feature.values[plan.id]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PricingFaq() {
  return (
    <dl className="space-y-6">
      {PRICING_FAQ.map((item) => (
        <div key={item.question}>
          <dt className="mb-1 font-semibold text-slate-900">{item.question}</dt>
          <dd className="text-sm leading-relaxed text-slate-600">
            {item.answer}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PricingCta() {
  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50 p-8 text-center">
      <h2 className="mb-2 text-xl font-bold text-slate-900">
        Mit dem Free-Tarif anfangen
      </h2>
      <p className="mb-6 text-sm text-slate-600">
        Zehn Texte, eine Site, voller Autopilot. Ohne Kreditkarte und ohne
        Frist. Wechseln kannst du, sobald es sich rechnet.
      </p>
      <Link
        href="/register"
        className="inline-block rounded-full bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800"
      >
        Kostenlos starten
      </Link>
    </div>
  );
}
