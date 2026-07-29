import { desc, eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { assertCanCreateText } from "@/lib/billing/subscription";
import { getDb, hasDatabase, texts } from "@/lib/db";
import { assignPixelIfNeeded } from "@/lib/vgwort/assign";
import {
  VGWORT_LONG_TEXT_LENGTH,
  VGWORT_MIN_TEXT_LENGTH,
} from "@/lib/vgwort/config";
import {
  buildPixelImgTag,
  buildSnippetTag,
  getAppBaseUrl,
} from "@/lib/vgwort/embed";
import {
  computeCharCount,
  contentToPlainText,
  deriveReportStatus,
} from "@/lib/vgwort/text";
import { createTextSchema } from "@/lib/validation/schemas";

function serializeText(text: typeof texts.$inferSelect) {
  const embedCode =
    text.publicCode && text.pixelDomain
      ? buildPixelImgTag(text.publicCode, text.pixelDomain)
      : null;

  return {
    id: text.id,
    siteId: text.siteId,
    title: text.title,
    canonicalUrl: text.canonicalUrl,
    charCount: text.charCount,
    issn: text.issn,
    publicCode: text.publicCode,
    pixelDomain: text.pixelDomain,
    reportStatus: text.reportStatus,
    accessCheckedAt: text.accessCheckedAt,
    reportedAt: text.reportedAt,
    reportError: text.reportError,
    messageCreatedDate: text.messageCreatedDate,
    embedCode,
    snippetCode: buildSnippetTag(text.siteId, getAppBaseUrl()),
    createdAt: text.createdAt,
    updatedAt: text.updatedAt,
  };
}

/**
 * Non-blocking hints. The ISSN rule comes from the METIS reform and applies
 * from the 2027 distribution, so we warn rather than reject.
 */
function buildTextWarnings(charCount: number, issn: string | null): string[] {
  const warnings: string[] = [];

  if (charCount < VGWORT_MIN_TEXT_LENGTH) {
    warnings.push(
      `Der Text hat ${charCount} Zeichen. Für eine Meldung sind mindestens ${VGWORT_MIN_TEXT_LENGTH} nötig.`,
    );
  }
  if (charCount >= VGWORT_LONG_TEXT_LENGTH && !issn) {
    warnings.push(
      "Texte ab 10.000 Zeichen brauchen nach der METIS-Reform eine ISSN. Trage sie nach, bevor du meldest.",
    );
  }

  return warnings;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    await requireSiteAccess(id);
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const db = getDb();
    const rows = await db.query.texts.findMany({
      where: eq(texts.siteId, id),
      orderBy: [desc(texts.createdAt)],
    });

    const filtered =
      status && status !== "all"
        ? rows.filter((row) => row.reportStatus === status)
        : rows;

    return jsonOk({ texts: filtered.map(serializeText) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { userId } = await requireSiteAccess(id);
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    await assertCanCreateText(userId);

    const body = await request.json();
    const parsed = createTextSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const data = parsed.data;
    const plain = contentToPlainText(data.content, data.isHtml);
    const charCount = computeCharCount(data.content, data.isHtml);
    const reportStatus = deriveReportStatus(charCount);

    const db = getDb();
    const [text] = await db
      .insert(texts)
      .values({
        siteId: id,
        title: data.title,
        canonicalUrl: data.canonicalUrl,
        contentHtml: data.isHtml ? data.content : null,
        contentPlain: plain,
        charCount,
        issn: data.issn ?? null,
        reportStatus,
      })
      .returning();

    let result = serializeText(text);
    const longEnough = charCount >= VGWORT_MIN_TEXT_LENGTH;

    if (longEnough) {
      const assign = await assignPixelIfNeeded(text.id);
      if (assign.assigned) {
        const updated = await db.query.texts.findFirst({
          where: eq(texts.id, text.id),
        });
        if (updated) result = serializeText(updated);
      }
    }

    await recordAudit(id, "text.created", {
      textId: text.id,
      charCount,
      assigned: result.publicCode !== null,
    });

    return jsonOk({
      text: result,
      assignResult: longEnough ? "attempted" : "too_short",
      warnings: buildTextWarnings(charCount, data.issn ?? null),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
