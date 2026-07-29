import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { PublicApiError, requireApiSite } from "@/lib/api/public-auth";
import { getDb, hasDatabase, texts } from "@/lib/db";
import { buildPixelImgTag, buildSnippetTag, getAppBaseUrl } from "@/lib/vgwort/embed";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const site = await requireApiSite(request);
    if (!hasDatabase()) throw new PublicApiError("Database unavailable", 503);

    const { id } = await context.params;
    const db = getDb();

    // Scoping to the site prevents reading another customer's text by id.
    const text = await db.query.texts.findFirst({
      where: and(eq(texts.id, id), eq(texts.siteId, site.id)),
    });

    if (!text) {
      return NextResponse.json({ error: "Text not found" }, { status: 404 });
    }

    return NextResponse.json({
      text: {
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
        snippetCode: buildSnippetTag(site.id, getAppBaseUrl()),
        accessCheckedAt: text.accessCheckedAt,
        reportedAt: text.reportedAt,
        reportError: text.reportError,
        createdAt: text.createdAt,
        updatedAt: text.updatedAt,
      },
    });
  } catch (error) {
    if (error instanceof PublicApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  }
}
