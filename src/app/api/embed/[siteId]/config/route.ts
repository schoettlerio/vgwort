import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb, hasDatabase, texts } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await context.params;

  if (!hasDatabase()) {
    return NextResponse.json({ mappings: [] });
  }

  const db = getDb();
  const rows = await db.query.texts.findMany({
    where: eq(texts.siteId, siteId),
    columns: {
      id: true,
      canonicalUrl: true,
      publicCode: true,
      pixelDomain: true,
    },
  });

  const mappings = rows
    .filter((row) => row.publicCode && row.pixelDomain)
    .map((row) => ({
      textId: row.id,
      url: row.canonicalUrl,
      publicCode: row.publicCode!,
      domain: row.pixelDomain!.replace(/^https?:\/\//, "").replace(/\/$/, ""),
    }));

  return NextResponse.json(
    { mappings },
    {
      headers: {
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}
