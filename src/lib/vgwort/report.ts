import { and, eq, inArray, isNotNull, ne } from "drizzle-orm";

import { recordAudit } from "@/lib/audit";
import { hasFeature } from "@/lib/billing/subscription";
import { decrypt } from "@/lib/crypto/encryption";
import {
  cronRuns,
  getDb,
  hasDatabase,
  sites,
  texts,
  type ReportStatus,
} from "@/lib/db";
import {
  notifyPixelsLow,
  notifyReportFailed,
  notifyTextReportable,
  notifyTextReported,
} from "@/lib/notifications";

import { availablePixelCount } from "./assign";
import { fetchPixelOverview, sendMessage } from "./client";
import {
  OVERVIEW_BATCH_SIZE,
  PIXEL_POOL_LOW_THRESHOLD,
  VGWORT_LONG_TEXT_LENGTH,
  VGWORT_MIN_TEXT_LENGTH,
} from "./config";
import type { SiteVgWortConfig, VgWortPixelOverview } from "./types";

export type ReportTextResult =
  | { ok: true; dryRun: boolean; createdDate?: string | null }
  | { ok: false; error: string };

export interface DailyJobResult {
  dryRun: boolean;
  sitesProcessed: number;
  sitesFailed: number;
  statusUpdated: number;
  reportableFound: number;
  reported: number;
  failed: number;
  errors: string[];
}

interface SyncResult {
  updated: number;
  errors: string[];
  /** Texts that changed into `reportable` during this run. */
  newlyReportable: Array<{ id: string; title: string; canonicalUrl: string }>;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export function isLimitReachedForLength(
  overview: VgWortPixelOverview,
  charCount: number,
): boolean {
  const years = overview.limitReachedInYear ?? [];
  let fullLimit = false;
  let reducedLimit = false;
  for (const year of years) {
    const type = year.type ?? year.state;
    if (type === "FULL_LIMIT") fullLimit = true;
    if (type === "REDUCED_LIMIT") reducedLimit = true;
  }
  if (fullLimit && charCount >= VGWORT_MIN_TEXT_LENGTH) return true;
  if (reducedLimit && charCount >= VGWORT_LONG_TEXT_LENGTH) return true;
  return false;
}

function resolveReportStatus(
  overview: VgWortPixelOverview,
  charCount: number,
): ReportStatus {
  if (overview.messageCreatedDate) return "reported";
  if (isLimitReachedForLength(overview, charCount)) return "reportable";
  return "counting";
}

function validateReportableText(text: {
  reportStatus: ReportStatus;
  charCount: number;
  publicCode: string | null;
  privateCode: string | null;
  canonicalUrl: string;
}): string | null {
  if (text.reportStatus === "reported") return "Already reported";
  if (!text.publicCode || !text.privateCode) return "No pixel assigned";
  if (text.charCount < VGWORT_MIN_TEXT_LENGTH) return "Text too short";
  if (text.reportStatus !== "reportable") {
    return "Minimum access limit not reached yet";
  }
  if (!text.canonicalUrl) return "Missing canonical URL";
  return null;
}

export async function syncSiteAccessCounts(
  siteId: string,
): Promise<SyncResult> {
  const empty: SyncResult = { updated: 0, errors: [], newlyReportable: [] };
  if (!hasDatabase()) return { ...empty, errors: ["No database"] };

  const db = getDb();
  const site = await db.query.sites.findFirst({ where: eq(sites.id, siteId) });
  if (!site) return { ...empty, errors: ["Site not found"] };

  let apiKey: string;
  try {
    apiKey = decrypt(site.vgwortApiKeyEncrypted);
  } catch {
    return { ...empty, errors: ["Failed to decrypt API key"] };
  }

  const rows = await db.query.texts.findMany({
    where: and(
      eq(texts.siteId, siteId),
      isNotNull(texts.publicCode),
      ne(texts.reportStatus, "reported"),
    ),
    columns: {
      id: true,
      title: true,
      canonicalUrl: true,
      charCount: true,
      publicCode: true,
      reportStatus: true,
      notifiedReportableAt: true,
    },
  });

  const publicIds = rows
    .map((r) => r.publicCode)
    .filter((code): code is string => Boolean(code));

  if (publicIds.length === 0) return empty;

  const overviewByPublicId = new Map<string, VgWortPixelOverview>();
  const errors: string[] = [];

  for (const batch of chunk(publicIds, OVERVIEW_BATCH_SIZE)) {
    try {
      const overviews = await fetchPixelOverview(apiKey, batch);
      for (const entry of overviews) {
        overviewByPublicId.set(entry.publicUID, entry);
      }
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  let updated = 0;
  const newlyReportable: SyncResult["newlyReportable"] = [];
  const now = new Date();

  for (const row of rows) {
    const code = row.publicCode;
    if (!code || !overviewByPublicId.has(code)) continue;

    const overview = overviewByPublicId.get(code)!;
    const reportStatus = resolveReportStatus(overview, row.charCount);
    const messageCreatedDate = overview.messageCreatedDate ?? null;

    // Skip writes when nothing changed — most texts are unchanged on most days.
    const unchanged =
      reportStatus === row.reportStatus && messageCreatedDate === null;
    if (unchanged) continue;

    await db
      .update(texts)
      .set({
        reportStatus,
        accessCheckedAt: now,
        messageCreatedDate,
        reportedAt: messageCreatedDate ? new Date(messageCreatedDate) : null,
        updatedAt: now,
      })
      .where(eq(texts.id, row.id));

    updated += 1;

    if (reportStatus === "reportable" && !row.notifiedReportableAt) {
      newlyReportable.push({
        id: row.id,
        title: row.title,
        canonicalUrl: row.canonicalUrl,
      });
    }
  }

  return { updated, errors, newlyReportable };
}

export async function reportText(
  textId: string,
  siteConfig: SiteVgWortConfig,
  options: { dryRun?: boolean } = {},
): Promise<ReportTextResult> {
  const dryRun = options.dryRun ?? true;
  if (!hasDatabase()) return { ok: false, error: "No database" };

  const db = getDb();
  const text = await db.query.texts.findFirst({
    where: eq(texts.id, textId),
  });

  if (!text) return { ok: false, error: "Text not found" };

  const validationError = validateReportableText(text);
  if (validationError) return { ok: false, error: validationError };

  const participants =
    siteConfig.ownInvolvement !== "AUTHOR" && siteConfig.cardNumber
      ? [{ cardNumber: siteConfig.cardNumber, involvement: "AUTHOR" as const }]
      : [];

  const payload = {
    privateIdentificationId: text.privateCode!,
    shortText: text.title.slice(0, 100),
    plainText: text.contentPlain,
    urls: [text.canonicalUrl],
    participants,
    ownInvolvement: siteConfig.ownInvolvement,
    aiDisclaimerAnswer: siteConfig.aiDisclaimerAnswer,
  };

  if (dryRun) {
    return { ok: true, dryRun: true };
  }

  const result = await sendMessage(siteConfig.apiKey, payload);
  const now = new Date();

  if (!result.ok) {
    const errorMessage = result.errorMessage ?? "Unknown error";

    await db
      .update(texts)
      .set({
        reportStatus: "rejected",
        reportError: errorMessage,
        updatedAt: now,
      })
      .where(eq(texts.id, textId));

    await recordAudit(text.siteId, "text.report_failed", {
      textId,
      error: errorMessage,
    });
    await notifyReportFailed({
      siteId: text.siteId,
      textId,
      title: text.title,
      error: errorMessage,
    });

    return { ok: false, error: errorMessage };
  }

  await db
    .update(texts)
    .set({
      reportStatus: "reported",
      reportedAt: result.createdDate ? new Date(result.createdDate) : now,
      messageCreatedDate: result.createdDate ?? null,
      reportError: null,
      notifiedReportedAt: now,
      updatedAt: now,
    })
    .where(eq(texts.id, textId));

  await recordAudit(text.siteId, "text.reported", {
    textId,
    createdDate: result.createdDate ?? null,
  });
  await notifyTextReported({
    siteId: text.siteId,
    textId,
    title: text.title,
    url: text.canonicalUrl,
  });

  return { ok: true, dryRun: false, createdDate: result.createdDate };
}

/** Processes one site. Errors are returned, never thrown. */
async function processSite(
  site: typeof sites.$inferSelect,
  forcedDryRun: boolean | undefined,
): Promise<{
  statusUpdated: number;
  reportableFound: number;
  reported: number;
  failed: number;
  errors: string[];
}> {
  const outcome = {
    statusUpdated: 0,
    reportableFound: 0,
    reported: 0,
    failed: 0,
    errors: [] as string[],
  };

  const db = getDb();
  const siteDryRun = forcedDryRun ?? site.dryRun;

  let apiKey: string;
  try {
    apiKey = decrypt(site.vgwortApiKeyEncrypted);
  } catch {
    outcome.errors.push(`${site.name}: API-Key konnte nicht entschlüsselt werden`);
    return outcome;
  }

  const sync = await syncSiteAccessCounts(site.id);
  outcome.statusUpdated += sync.updated;
  outcome.errors.push(...sync.errors.map((e) => `${site.name}: ${e}`));

  // Tell the owner about newly reportable texts before we try to report them,
  // so a dry-run site still learns that something is ready.
  for (const text of sync.newlyReportable) {
    await notifyTextReportable({
      siteId: site.id,
      textId: text.id,
      title: text.title,
      url: text.canonicalUrl,
    });
    await db
      .update(texts)
      .set({ notifiedReportableAt: new Date() })
      .where(eq(texts.id, text.id));
  }

  const autoReportAllowed = await hasFeature(site.userId, "autoReport");

  const candidates = await db.query.texts.findMany({
    where: and(
      eq(texts.siteId, site.id),
      isNotNull(texts.privateCode),
      inArray(texts.reportStatus, ["reportable", "rejected"]),
    ),
  });

  const reportable = candidates.filter((text) => !validateReportableText(text));
  outcome.reportableFound += reportable.length;

  if (!autoReportAllowed && reportable.length > 0) {
    outcome.errors.push(
      `${site.name}: Automatische Meldung ist im aktuellen Tarif nicht enthalten (${reportable.length} Texte warten)`,
    );
  } else {
    const siteConfig: SiteVgWortConfig = {
      apiKey,
      domain: site.vgwortDomain,
      ownInvolvement: site.ownInvolvement,
      aiDisclaimerAnswer: site.aiDisclaimerAnswer,
      cardNumber: site.vgwortCardNumber,
    };

    for (const text of reportable) {
      try {
        const result = await reportText(text.id, siteConfig, {
          dryRun: siteDryRun,
        });
        if (result.ok) {
          outcome.reported += 1;
        } else {
          outcome.failed += 1;
          outcome.errors.push(`${site.name} / ${text.title}: ${result.error}`);
        }
      } catch (error) {
        outcome.failed += 1;
        outcome.errors.push(
          `${site.name} / ${text.title}: ${(error as Error).message}`,
        );
      }
    }
  }

  // Warn before the pool runs dry, otherwise new texts silently get no pixel.
  const remaining = await availablePixelCount(site.id);
  if (remaining <= PIXEL_POOL_LOW_THRESHOLD) {
    await notifyPixelsLow({
      siteId: site.id,
      siteName: site.name,
      remaining,
    });
  }

  return outcome;
}

export async function runDailyJob(
  options: { dryRun?: boolean } = {},
): Promise<DailyJobResult> {
  const result: DailyJobResult = {
    dryRun: options.dryRun ?? false,
    sitesProcessed: 0,
    sitesFailed: 0,
    statusUpdated: 0,
    reportableFound: 0,
    reported: 0,
    failed: 0,
    errors: [],
  };

  if (!hasDatabase()) {
    result.errors.push("No database");
    return result;
  }

  const db = getDb();
  const startedAt = new Date();

  const [run] = await db
    .insert(cronRuns)
    .values({ startedAt, dryRun: result.dryRun })
    .returning({ id: cronRuns.id });

  const allSites = await db.query.sites.findMany();

  for (const site of allSites) {
    result.sitesProcessed += 1;
    try {
      const outcome = await processSite(site, options.dryRun);
      result.statusUpdated += outcome.statusUpdated;
      result.reportableFound += outcome.reportableFound;
      result.reported += outcome.reported;
      result.failed += outcome.failed;
      result.errors.push(...outcome.errors);
    } catch (error) {
      // One broken site must not stop the run for everyone else.
      result.sitesFailed += 1;
      result.errors.push(`${site.name}: ${(error as Error).message}`);
    }
  }

  if (run) {
    await db
      .update(cronRuns)
      .set({
        finishedAt: new Date(),
        sitesProcessed: result.sitesProcessed,
        statusUpdated: result.statusUpdated,
        reported: result.reported,
        failed: result.failed,
        // Keep the row small; the full list stays in the response.
        errors: result.errors.slice(0, 50),
      })
      .where(eq(cronRuns.id, run.id));
  }

  return result;
}
