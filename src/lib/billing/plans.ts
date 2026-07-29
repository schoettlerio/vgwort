/**
 * Single source of truth for pricing and plan limits.
 *
 * Prices are gross (Endpreis incl. VAT) because the German Preisangabenverordnung
 * requires consumers to see the final price. Stripe prices must be created with
 * `tax_behavior: "inclusive"` so the gross amount charged matches what we show.
 */

export type PlanId = "free" | "solo" | "pro" | "agency";
export type BillingInterval = "month" | "year";

/** Regular taxation (Regelbesteuerung). Set to 0 and VAT_ENABLED=false for §19 UStG. */
export const VAT_RATE = 0.19;
export const VAT_ENABLED = true;

/** Unlimited is expressed as null so limits stay JSON-serialisable. */
export type Limit = number | null;

export interface PlanLimits {
  maxSites: Limit;
  /** Total registered texts across all sites. One text ≈ one potential payout. */
  maxTexts: Limit;
  autoReport: boolean;
  snippet: boolean;
  emailNotifications: boolean;
  csvImport: boolean;
  publicApi: boolean;
  webhooks: boolean;
}

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  /** Gross price in cents per interval. Free plan is 0 for both. */
  grossCents: Record<BillingInterval, number>;
  limits: PlanLimits;
  support: string;
  highlighted?: boolean;
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Ausprobieren, ohne Karte und ohne Frist.",
    grossCents: { month: 0, year: 0 },
    limits: {
      maxSites: 1,
      maxTexts: 10,
      autoReport: true,
      snippet: true,
      emailNotifications: false,
      csvImport: false,
      publicApi: false,
      webhooks: false,
    },
    support: "Docs",
  },
  solo: {
    id: "solo",
    name: "Solo",
    tagline: "Für einen Blog mit regelmäßigen Texten.",
    grossCents: { month: 490, year: 3900 },
    limits: {
      maxSites: 1,
      maxTexts: 50,
      autoReport: true,
      snippet: true,
      emailNotifications: true,
      csvImport: true,
      publicApi: false,
      webhooks: false,
    },
    support: "E-Mail",
    highlighted: true,
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Mehrere Projekte, hohes Textvolumen, API-Zugang.",
    grossCents: { month: 990, year: 9900 },
    limits: {
      maxSites: 3,
      maxTexts: 250,
      autoReport: true,
      snippet: true,
      emailNotifications: true,
      csvImport: true,
      publicApi: true,
      webhooks: false,
    },
    support: "E-Mail",
  },
  agency: {
    id: "agency",
    name: "Agentur",
    tagline: "Mehrere Kunden unter einem Dach, voll automatisiert.",
    grossCents: { month: 2490, year: 24900 },
    limits: {
      maxSites: null,
      maxTexts: null,
      autoReport: true,
      snippet: true,
      emailNotifications: true,
      csvImport: true,
      publicApi: true,
      webhooks: true,
    },
    support: "Priorität",
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "solo", "pro", "agency"];

/** Paid plans in ascending order — used for upgrade suggestions. */
export const PAID_PLAN_ORDER: PlanId[] = ["solo", "pro", "agency"];

export function getPlan(planId: PlanId): Plan {
  return PLANS[planId];
}

export function isPlanId(value: string): value is PlanId {
  return value in PLANS;
}

export function isBillingInterval(value: string): value is BillingInterval {
  return value === "month" || value === "year";
}

/** Net amount in cents, derived from the gross price. */
export function netCents(grossCents: number): number {
  if (!VAT_ENABLED) return grossCents;
  return Math.round(grossCents / (1 + VAT_RATE));
}

/** VAT portion in cents contained in the gross price. */
export function vatCents(grossCents: number): number {
  return grossCents - netCents(grossCents);
}

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

/** What a customer saves per year by paying yearly instead of monthly. */
export function yearlySavingCents(plan: Plan): number {
  return plan.grossCents.month * 12 - plan.grossCents.year;
}

export function yearlySavingPercent(plan: Plan): number {
  const monthlyTotal = plan.grossCents.month * 12;
  if (monthlyTotal === 0) return 0;
  return Math.round((yearlySavingCents(plan) / monthlyTotal) * 100);
}

export function formatLimit(limit: Limit): string {
  return limit === null ? "Unbegrenzt" : String(limit);
}

/**
 * Stripe price IDs live in env so the same code runs against test and live mode.
 * Returns null for the free plan or when the price is not configured yet.
 */
export function getStripePriceId(
  planId: PlanId,
  interval: BillingInterval,
): string | null {
  if (planId === "free") return null;
  const key = `STRIPE_PRICE_${planId.toUpperCase()}_${interval === "year" ? "YEAR" : "MONTH"}`;
  return process.env[key] ?? null;
}

/**
 * Maps a Stripe price back to our plan, so webhook payloads can be applied
 * without trusting the metadata Stripe echoes back.
 */
export function resolvePlanFromPriceId(
  priceId: string,
): { planId: PlanId; interval: BillingInterval } | null {
  for (const planId of PAID_PLAN_ORDER) {
    for (const interval of ["month", "year"] as BillingInterval[]) {
      if (getStripePriceId(planId, interval) === priceId) {
        return { planId, interval };
      }
    }
  }
  return null;
}

/** True when every paid plan has both Stripe prices configured. */
export function isBillingConfigured(): boolean {
  if (!process.env.STRIPE_SECRET_KEY) return false;
  return PAID_PLAN_ORDER.every(
    (planId) =>
      getStripePriceId(planId, "month") && getStripePriceId(planId, "year"),
  );
}
