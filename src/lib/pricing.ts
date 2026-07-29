/**
 * Marketing view over the billing configuration.
 *
 * Everything here is derived from `@/lib/billing/plans` on purpose: the price a
 * visitor sees and the price Stripe charges must come from the same numbers.
 */

import {
  formatEuro,
  formatLimit,
  PLANS,
  PLAN_ORDER,
  VAT_RATE,
  yearlySavingCents,
  type PlanId,
} from "@/lib/billing/plans";

export type { PlanId };

export interface PricingFeature {
  id: string;
  label: string;
  values: Record<PlanId, string>;
}

export interface PricingPlanView {
  id: PlanId;
  name: string;
  description: string;
  yearlyPrice: string;
  monthlyPrice: string;
  priceNote: string;
  savingNote: string | null;
  highlighted: boolean;
  cta: string;
}

function yesNo(value: boolean): string {
  return value ? "Ja" : "—";
}

export const PRICING_PLANS: PricingPlanView[] = PLAN_ORDER.map((id) => {
  const plan = PLANS[id];
  const isFree = plan.grossCents.year === 0;
  const saving = yearlySavingCents(plan);

  return {
    id,
    name: plan.name,
    description: plan.tagline,
    yearlyPrice: isFree ? "0 €" : formatEuro(plan.grossCents.year),
    monthlyPrice: isFree ? "0 €" : formatEuro(plan.grossCents.month),
    priceNote: isFree ? "dauerhaft kostenlos" : "pro Jahr",
    savingNote:
      !isFree && saving > 0
        ? `${formatEuro(saving)} günstiger als monatlich`
        : null,
    highlighted: plan.highlighted ?? false,
    cta: isFree ? "Kostenlos starten" : "Auswählen",
  };
});

export const PRICING_FEATURES: PricingFeature[] = [
  {
    id: "texts",
    label: "Texte",
    values: mapPlans((p) => formatLimit(p.limits.maxTexts)),
  },
  {
    id: "sites",
    label: "Sites",
    values: mapPlans((p) => formatLimit(p.limits.maxSites)),
  },
  {
    id: "auto-report",
    label: "Automatische Meldung",
    values: mapPlans((p) => yesNo(p.limits.autoReport)),
  },
  {
    id: "snippet",
    label: "JavaScript-Snippet",
    values: mapPlans((p) => yesNo(p.limits.snippet)),
  },
  {
    id: "email",
    label: "E-Mail-Benachrichtigungen",
    values: mapPlans((p) => yesNo(p.limits.emailNotifications)),
  },
  {
    id: "csv-import",
    label: "CSV-Import Zählmarken",
    values: mapPlans((p) => yesNo(p.limits.csvImport)),
  },
  {
    id: "api",
    label: "REST-API",
    values: mapPlans((p) => yesNo(p.limits.publicApi)),
  },
  {
    id: "webhooks",
    label: "Webhooks",
    values: mapPlans((p) => yesNo(p.limits.webhooks)),
  },
  {
    id: "support",
    label: "Support",
    values: mapPlans((p) => p.support),
  },
];

function mapPlans(
  pick: (plan: (typeof PLANS)[PlanId]) => string,
): Record<PlanId, string> {
  return PLAN_ORDER.reduce(
    (acc, id) => {
      acc[id] = pick(PLANS[id]);
      return acc;
    },
    {} as Record<PlanId, string>,
  );
}

export const PRICING_FAQ = [
  {
    question: "Lohnt sich das überhaupt?",
    answer:
      "Die VG WORT hat für 2025 rund 19,73 € pro gemeldetem Text ausgeschüttet. Wer 50 Texte meldet, kommt also grob auf 1.000 €. Der Solo-Tarif kostet davon rund 4 %.",
  },
  {
    question: "Warum ein Jahresabo?",
    answer:
      "Weil die VG WORT im Jahresrhythmus arbeitet: Meldeschluss ist der 31. Januar, ausgezahlt wird im Herbst. Ein Jahresabo passt zu diesem Zyklus und ist günstiger als zwölf Monatszahlungen. Monatlich geht trotzdem.",
  },
  {
    question: "Kann ich jederzeit kündigen?",
    answer:
      "Ja. Monatsabos zum Monatsende, Jahresabos zum Ende der Laufzeit. Die Kündigung läuft über das Stripe-Kundenportal, das du im Dashboard unter Tarif findest.",
  },
  {
    question: "Was passiert mit meinen Texten, wenn ich kündige?",
    answer:
      "Deine Daten bleiben erhalten und du fällst auf den Free-Tarif zurück. Bereits gemeldete Texte sind bei der VG WORT gemeldet und bleiben davon unberührt. Überzählige Texte werden nicht gelöscht, du kannst nur keine neuen mehr anlegen.",
  },
  {
    question: "Brauche ich eine VG-WORT-Mitgliedschaft?",
    answer:
      "Ja. Zaehlmarke.de ist ein technischer Dienstleister. Du bleibst Mitglied und Urheber und meldest über deinen eigenen T.O.M.-Zugang.",
  },
  {
    question: "Sind die Preise brutto oder netto?",
    answer:
      `Alle genannten Preise sind Endpreise inklusive ${Math.round(VAT_RATE * 100)} % Umsatzsteuer. Geschäftskunden können im Checkout eine USt-IdNr. hinterlegen.`,
  },
];
