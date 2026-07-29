import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { PublicApiError, requireApiSite } from "@/lib/api/public-auth";
import { recordAudit } from "@/lib/audit";
import { assertCanCreateText, PlanLimitError } from "@/lib/billing/subscription";
import { getDb, hasDatabase, texts } from "@/lib/db";
import { assignPixelIfNeeded } from "@/lib/vgwort/assign";
import { VGWORT_MIN_TEXT_LENGTH } from "@/lib/vgwort/config";
import { buildPixelImgTag } from "@/lib/vgwort/embed";
import {
  computeCharCount,
  contentToPlainText,
  deriveReportStatus,
} from "@/lib/vgwort/text";
import { publicCreateTextSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

/** Public representation — never exposes privateCode or stored content. */
function serialize(text: typeof texts.$inferSelect) {
  return {
    id: text.id,
    title: text.title,
    url: text.canonicalUrl,
    charCount: text.charCount,
    issn: text.issn,
    status: text.reportStatus,
    publicCode: text.publicCode,
    pixelDomain: text.pixelDomain,
    embedCode:
      text.publicCode && text.pixelDomain
        ? buildPixelImgTag(text.publicCode, text.pixelDomain)
        : null,
    reportedAt: text.reportedAt,
    createdAt: text.createdAt,
  };
}

function toResponse(error: unknown) {
  if (error instanceof PublicApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof PlanLimitError) {
    return NextResponse.json(
      { error: error.message, code: "plan_limit" },
      { status: 402 },
    );
  }
  return NextResponse.json(
    { error: (error as Error).message ?? "Unknown error" },
    { status: 400 },
  );
}

export async function GET(request: Request) {
  try {
    const site = await requireApiSite(request);
    if (!hasDatabase()) throw new PublicApiError("Database unavailable", 503);

    const db = getDb();
    const rows = await db.query.texts.findMany({
      where: eq(texts.siteId, site.id),
      orderBy: [desc(texts.createdAt)],
      limit: 200,
    });

    return NextResponse.json({ texts: rows.map(serialize) });
  } catch (error) {
    return toResponse(error);
  }
}

/**
 * Registers a text and assigns a counting mark in one call. Idempotent on the
 * canonical URL: posting the same URL twice returns the existing record rather
 * than burning a second mark.
 */
export async function POST(request: Request) {
  try {
    const site = await requireApiSite(request);
    if (!hasDatabase()) throw new PublicApiError("Database unavailable", 503);

    const body = await request.json().catch(() => null);
    const parsed = publicCreateTextSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 422 },
      );
    }

    const data = parsed.data;
    const db = getDb();

    const existing = await db.query.texts.findFirst({
      where: and(eq(texts.siteId, site.id), eq(texts.canonicalUrl, data.url)),
    });
    if (existing) {
      return NextResponse.json(
        { text: serialize(existing), created: false },
        { status: 200 },
      );
    }

    await assertCanCreateText(site.userId);

    const plain = contentToPlainText(data.content, data.isHtml);
    const charCount = computeCharCount(data.content, data.isHtml);

    const [text] = await db
      .insert(texts)
      .values({
        siteId: site.id,
        title: data.title,
        canonicalUrl: data.url,
        contentHtml: data.isHtml ? data.content : null,
        contentPlain: plain,
        charCount,
        issn: data.issn ?? null,
        reportStatus: deriveReportStatus(charCount),
      })
      .returning();

    let result = text;
    if (charCount >= VGWORT_MIN_TEXT_LENGTH) {
      const assign = await assignPixelIfNeeded(text.id);
      if (assign.assigned) {
        const updated = await db.query.texts.findFirst({
          where: eq(texts.id, text.id),
        });
        if (updated) result = updated;
      }
    }

    await recordAudit(site.id, "text.created", {
      textId: text.id,
      source: "public_api",
    });

    return NextResponse.json(
      { text: serialize(result), created: true },
      { status: 201 },
    );
  } catch (error) {
    return toResponse(error);
  }
}
