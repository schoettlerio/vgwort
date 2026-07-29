import { and, count, eq, isNull } from "drizzle-orm";

import { decrypt } from "@/lib/crypto/encryption";
import { getDb, hasDatabase, pixelPool, sites, texts } from "@/lib/db";

import { orderPixels } from "./client";
import {
  AUTO_ORDER_BATCH,
  MAX_ORDER_PER_REQUEST,
  VGWORT_MIN_TEXT_LENGTH,
} from "./config";
import type { OrderPixelResult } from "./types";

export type AssignResult =
  | { assigned: true; publicCode: string; domain: string }
  | {
      assigned: false;
      reason:
        | "no_database"
        | "already"
        | "too_short"
        | "no_pixels"
        | "not_found"
        | "no_api_key";
    };

export async function storeOrderedPixels(
  siteId: string,
  order: OrderPixelResult,
  fallbackDomain?: string,
): Promise<number> {
  if (!hasDatabase() || order.pixels.length === 0) return 0;
  const db = getDb();
  const domain = order.domain || fallbackDomain || "";

  await db.insert(pixelPool).values(
    order.pixels.map((p) => ({
      siteId,
      publicCode: p.publicIdentificationId,
      privateCode: p.privateIdentificationId,
      domain,
      status: "available" as const,
      orderedAt: new Date(),
    })),
  );

  return order.pixels.length;
}

export async function orderAndStorePixels(
  siteId: string,
  apiKey: string,
  count: number,
  fallbackDomain?: string,
): Promise<number> {
  if (!Number.isInteger(count) || count < 1) return 0;

  let remaining = count;
  let stored = 0;

  while (remaining > 0) {
    const batch = Math.min(remaining, MAX_ORDER_PER_REQUEST);
    const order = await orderPixels(apiKey, batch);
    stored += await storeOrderedPixels(siteId, order, fallbackDomain);
    remaining -= batch;
  }

  return stored;
}

export async function availablePixelCount(siteId: string): Promise<number> {
  if (!hasDatabase()) return 0;
  const db = getDb();
  const [row] = await db
    .select({ value: count() })
    .from(pixelPool)
    .where(
      and(eq(pixelPool.siteId, siteId), eq(pixelPool.status, "available")),
    );
  return row?.value ?? 0;
}

async function claimFreePixel(siteId: string, textId: string) {
  const db = getDb();
  const candidate = await db.query.pixelPool.findFirst({
    where: and(
      eq(pixelPool.siteId, siteId),
      eq(pixelPool.status, "available"),
      isNull(pixelPool.assignedTextId),
    ),
  });
  if (!candidate) return null;

  const [claimed] = await db
    .update(pixelPool)
    .set({
      status: "assigned",
      assignedTextId: textId,
      assignedAt: new Date(),
    })
    .where(
      and(
        eq(pixelPool.id, candidate.id),
        eq(pixelPool.status, "available"),
      ),
    )
    .returning();

  return claimed ?? null;
}

export async function assignPixelIfNeeded(
  textId: string,
  options: { autoOrder?: boolean } = {},
): Promise<AssignResult> {
  const autoOrder = options.autoOrder ?? true;
  if (!hasDatabase()) return { assigned: false, reason: "no_database" };

  const db = getDb();
  const text = await db.query.texts.findFirst({
    where: eq(texts.id, textId),
    with: { site: true },
  });

  if (!text) return { assigned: false, reason: "not_found" };
  if (text.publicCode) return { assigned: false, reason: "already" };
  if (text.charCount < VGWORT_MIN_TEXT_LENGTH) {
    return { assigned: false, reason: "too_short" };
  }

  let pixel = await claimFreePixel(text.siteId, textId);

  if (!pixel && autoOrder) {
    try {
      const apiKey = decrypt(text.site.vgwortApiKeyEncrypted);
      await orderAndStorePixels(
        text.siteId,
        apiKey,
        AUTO_ORDER_BATCH,
        text.site.vgwortDomain,
      );
      pixel = await claimFreePixel(text.siteId, textId);
    } catch {
      // Order failed — treat as empty pool.
    }
  }

  if (!pixel) return { assigned: false, reason: "no_pixels" };

  await db
    .update(texts)
    .set({
      publicCode: pixel.publicCode,
      privateCode: pixel.privateCode,
      pixelDomain: pixel.domain,
      reportStatus: "counting",
      updatedAt: new Date(),
    })
    .where(eq(texts.id, textId));

  return {
    assigned: true,
    publicCode: pixel.publicCode,
    domain: pixel.domain,
  };
}

export async function importPixelsFromCsv(
  siteId: string,
  rows: Array<{ publicCode: string; privateCode: string; domain: string }>,
): Promise<number> {
  if (!hasDatabase() || rows.length === 0) return 0;
  const db = getDb();

  await db.insert(pixelPool).values(
    rows.map((row) => ({
      siteId,
      publicCode: row.publicCode.trim(),
      privateCode: row.privateCode.trim(),
      domain: row.domain.trim(),
      status: "available" as const,
      orderedAt: new Date(),
    })),
  );

  return rows.length;
}

export async function getSiteApiKey(siteId: string): Promise<string | null> {
  if (!hasDatabase()) return null;
  const db = getDb();
  const site = await db.query.sites.findFirst({
    where: eq(sites.id, siteId),
    columns: { vgwortApiKeyEncrypted: true },
  });
  if (!site) return null;
  try {
    return decrypt(site.vgwortApiKeyEncrypted);
  } catch {
    return null;
  }
}
