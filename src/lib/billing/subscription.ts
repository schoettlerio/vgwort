import { and, count, eq, inArray } from "drizzle-orm";

import {
  getDb,
  hasDatabase,
  sites,
  subscriptions,
  texts,
  type Subscription,
} from "@/lib/db";

import {
  getPlan,
  type Limit,
  type Plan,
  type PlanId,
  type PlanLimits,
} from "./plans";

export interface PlanUsage {
  sites: number;
  texts: number;
}

export interface PlanState {
  planId: PlanId;
  plan: Plan;
  subscription: Subscription | null;
  /** True while Stripe is still retrying a failed payment. */
  paymentOverdue: boolean;
}

/**
 * Statuses that keep the paid plan active. `past_due` is included on purpose:
 * Stripe retries a failed card for days and locking the account out
 * immediately would block the very reporting the customer paid for.
 */
const ENTITLING_STATUSES = ["active", "trialing", "past_due"] as const;

export async function getPlanState(userId: string): Promise<PlanState> {
  if (!hasDatabase()) {
    return {
      planId: "free",
      plan: getPlan("free"),
      subscription: null,
      paymentOverdue: false,
    };
  }

  const db = getDb();
  const subscription =
    (await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
    })) ?? null;

  const entitled =
    subscription !== null &&
    (ENTITLING_STATUSES as readonly string[]).includes(subscription.status);

  const planId: PlanId = entitled ? subscription!.plan : "free";

  return {
    planId,
    plan: getPlan(planId),
    subscription,
    paymentOverdue: subscription?.status === "past_due",
  };
}

export async function getUserPlanId(userId: string): Promise<PlanId> {
  return (await getPlanState(userId)).planId;
}

export async function getUsage(userId: string): Promise<PlanUsage> {
  if (!hasDatabase()) return { sites: 0, texts: 0 };
  const db = getDb();

  const siteRows = await db
    .select({ id: sites.id })
    .from(sites)
    .where(eq(sites.userId, userId));

  if (siteRows.length === 0) return { sites: 0, texts: 0 };

  const [textRow] = await db
    .select({ value: count() })
    .from(texts)
    .where(
      inArray(
        texts.siteId,
        siteRows.map((s) => s.id),
      ),
    );

  return { sites: siteRows.length, texts: textRow?.value ?? 0 };
}

/** Thrown when an action would exceed the plan. Carries a German message. */
export class PlanLimitError extends Error {
  constructor(
    message: string,
    readonly planId: PlanId,
    readonly limitKey: keyof PlanLimits,
  ) {
    super(message);
    this.name = "PlanLimitError";
  }
}

function withinLimit(current: number, limit: Limit): boolean {
  return limit === null || current < limit;
}

export async function assertCanCreateSite(userId: string): Promise<void> {
  const { plan, planId } = await getPlanState(userId);
  const usage = await getUsage(userId);

  if (!withinLimit(usage.sites, plan.limits.maxSites)) {
    throw new PlanLimitError(
      `Der Tarif ${plan.name} erlaubt ${plan.limits.maxSites} Site(s). Für mehr Projekte brauchst du einen größeren Tarif.`,
      planId,
      "maxSites",
    );
  }
}

export async function assertCanCreateText(userId: string): Promise<void> {
  const { plan, planId } = await getPlanState(userId);
  const usage = await getUsage(userId);

  if (!withinLimit(usage.texts, plan.limits.maxTexts)) {
    throw new PlanLimitError(
      `Der Tarif ${plan.name} umfasst ${plan.limits.maxTexts} Texte. Du hast ${usage.texts} registriert. Mit einem größeren Tarif kannst du weitere anlegen.`,
      planId,
      "maxTexts",
    );
  }
}

/** Guards boolean feature flags such as publicApi, webhooks or csvImport. */
export async function assertFeature(
  userId: string,
  feature: keyof PlanLimits,
  label: string,
): Promise<void> {
  const { plan, planId } = await getPlanState(userId);
  if (plan.limits[feature] !== true) {
    throw new PlanLimitError(
      `${label} ist im Tarif ${plan.name} nicht enthalten.`,
      planId,
      feature,
    );
  }
}

export async function hasFeature(
  userId: string,
  feature: keyof PlanLimits,
): Promise<boolean> {
  const { plan } = await getPlanState(userId);
  return plan.limits[feature] === true;
}

/** Resolves the owning user of a site — needed to check limits from site scope. */
export async function getSiteOwnerId(siteId: string): Promise<string | null> {
  if (!hasDatabase()) return null;
  const db = getDb();
  const site = await db.query.sites.findFirst({
    where: eq(sites.id, siteId),
    columns: { userId: true },
  });
  return site?.userId ?? null;
}

/** Counts texts belonging to one site — used by the public API quota display. */
export async function countSiteTexts(siteId: string): Promise<number> {
  if (!hasDatabase()) return 0;
  const db = getDb();
  const [row] = await db
    .select({ value: count() })
    .from(texts)
    .where(eq(texts.siteId, siteId));
  return row?.value ?? 0;
}

export async function countSitesForUser(userId: string): Promise<number> {
  if (!hasDatabase()) return 0;
  const db = getDb();
  const [row] = await db
    .select({ value: count() })
    .from(sites)
    .where(and(eq(sites.userId, userId)));
  return row?.value ?? 0;
}
