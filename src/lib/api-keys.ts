import { createHash, randomBytes } from "crypto";
import { and, desc, eq, isNull } from "drizzle-orm";

import { apiKeys, getDb, hasDatabase, sites, type Site } from "@/lib/db";

const KEY_PREFIX = "zm_live_";

function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export interface CreatedApiKey {
  id: string;
  /** Full key — shown once, never retrievable afterwards. */
  key: string;
  prefix: string;
}

export async function createApiKey(
  siteId: string,
  name: string,
): Promise<CreatedApiKey> {
  if (!hasDatabase()) throw new Error("Database not configured");
  const db = getDb();

  const key = `${KEY_PREFIX}${randomBytes(24).toString("base64url")}`;
  // Enough to recognise the key in a list without being guessable.
  const prefix = key.slice(0, KEY_PREFIX.length + 6);

  const [row] = await db
    .insert(apiKeys)
    .values({ siteId, name, keyHash: hashKey(key), keyPrefix: prefix })
    .returning({ id: apiKeys.id });

  return { id: row.id, key, prefix };
}

export async function listApiKeys(siteId: string) {
  if (!hasDatabase()) return [];
  const db = getDb();
  return db.query.apiKeys.findMany({
    where: and(eq(apiKeys.siteId, siteId), isNull(apiKeys.revokedAt)),
    columns: {
      id: true,
      name: true,
      keyPrefix: true,
      lastUsedAt: true,
      createdAt: true,
    },
    orderBy: [desc(apiKeys.createdAt)],
  });
}

export async function revokeApiKey(
  siteId: string,
  keyId: string,
): Promise<boolean> {
  if (!hasDatabase()) return false;
  const db = getDb();

  const revoked = await db
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(and(eq(apiKeys.id, keyId), eq(apiKeys.siteId, siteId)))
    .returning({ id: apiKeys.id });

  return revoked.length > 0;
}

/**
 * Resolves a bearer token to its site. The lookup is by hash, so the raw key
 * never has to be stored or compared in the clear.
 */
export async function resolveApiKey(key: string): Promise<Site | null> {
  if (!hasDatabase()) return null;
  if (!key.startsWith(KEY_PREFIX)) return null;

  const db = getDb();
  const row = await db.query.apiKeys.findFirst({
    where: and(eq(apiKeys.keyHash, hashKey(key)), isNull(apiKeys.revokedAt)),
    columns: { id: true, siteId: true },
  });

  if (!row) return null;

  const site = await db.query.sites.findFirst({
    where: eq(sites.id, row.siteId),
  });
  if (!site) return null;

  // Fire and forget; a failed timestamp update must not block the request.
  void db
    .update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, row.id))
    .catch(() => {});

  return site;
}

/** Extracts the bearer token from an incoming public API request. */
export function readBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}
