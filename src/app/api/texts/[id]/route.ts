import { eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { getDb, hasDatabase, texts } from "@/lib/db";
import {
  computeCharCount,
  contentToPlainText,
  deriveReportStatus,
} from "@/lib/vgwort/text";
import { updateTextSchema } from "@/lib/validation/schemas";

import { getTextForUser, serializeText } from "./helpers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const text = await getTextForUser(id);
    return jsonOk({ text: serializeText(text) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const existing = await getTextForUser(id);
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const body = await request.json().catch(() => null);
    const parsed = updateTextSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Ungültige Eingabe.");
    }

    const data = parsed.data;
    const alreadyReported = existing.reportStatus === "reported";

    // The reported text and its URL are what the VG WORT has on file. Changing
    // them afterwards would make our record disagree with the actual report.
    if (alreadyReported && (data.content !== undefined || data.canonicalUrl)) {
      return jsonError(
        "Dieser Text ist bereits gemeldet. Inhalt und URL lassen sich nicht mehr ändern.",
      );
    }

    const update: Partial<typeof texts.$inferInsert> = { updatedAt: new Date() };

    if (data.title) update.title = data.title;
    if (data.canonicalUrl) update.canonicalUrl = data.canonicalUrl;
    if (data.issn !== undefined) update.issn = data.issn === "" ? null : data.issn;

    if (data.content !== undefined) {
      const plain = contentToPlainText(data.content, data.isHtml);
      const charCount = computeCharCount(data.content, data.isHtml);
      update.contentHtml = data.isHtml ? data.content : null;
      update.contentPlain = plain;
      update.charCount = charCount;

      // A text that grew past the minimum should stop being flagged too short;
      // one that shrank below it must not stay reportable.
      if (existing.reportStatus === "too_short" || existing.publicCode === null) {
        update.reportStatus = deriveReportStatus(charCount);
      }
    }

    const db = getDb();
    const [updated] = await db
      .update(texts)
      .set(update)
      .where(eq(texts.id, id))
      .returning();

    await recordAudit(existing.siteId, "text.updated", {
      textId: id,
      fields: Object.keys(update).filter((k) => k !== "updatedAt"),
    });

    return jsonOk({ text: serializeText(updated) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const existing = await getTextForUser(id);
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    // The pool row keeps status "assigned" with a null text reference, so the
    // mark is never handed to a different URL. Counts already collected under
    // that mark belong to the deleted text and must not be reused.
    const db = getDb();
    await db.delete(texts).where(eq(texts.id, id));

    await recordAudit(existing.siteId, "text.deleted", {
      textId: id,
      title: existing.title,
      wasReported: existing.reportStatus === "reported",
    });

    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
