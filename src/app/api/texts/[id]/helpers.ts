import { eq } from "drizzle-orm";

import { requireUser } from "@/lib/auth/guards";
import { getDb, hasDatabase, sites, texts } from "@/lib/db";
import {
  buildPixelImgTag,
  buildSnippetTag,
  getAppBaseUrl,
} from "@/lib/vgwort/embed";

export async function getTextForUser(textId: string) {
  const { userId } = await requireUser();
  if (!hasDatabase()) throw new Error("No database");

  const db = getDb();
  const text = await db.query.texts.findFirst({
    where: eq(texts.id, textId),
    with: { site: true },
  });

  if (!text || text.site.userId !== userId) {
    throw new Error("Text not found");
  }

  return text;
}

export function serializeText(
  text: typeof texts.$inferSelect & { site?: typeof sites.$inferSelect },
) {
  const embedCode =
    text.publicCode && text.pixelDomain
      ? buildPixelImgTag(text.publicCode, text.pixelDomain)
      : null;

  return {
    id: text.id,
    siteId: text.siteId,
    title: text.title,
    canonicalUrl: text.canonicalUrl,
    contentPlain: text.contentPlain,
    charCount: text.charCount,
    publicCode: text.publicCode,
    pixelDomain: text.pixelDomain,
    reportStatus: text.reportStatus,
    accessCheckedAt: text.accessCheckedAt,
    reportedAt: text.reportedAt,
    reportError: text.reportError,
    messageCreatedDate: text.messageCreatedDate,
    embedCode,
    snippetCode: buildSnippetTag(text.siteId, getAppBaseUrl()),
    dryRun: text.site?.dryRun,
    createdAt: text.createdAt,
    updatedAt: text.updatedAt,
  };
}
