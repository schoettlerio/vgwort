import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { and, eq } from "drizzle-orm";

import { decrypt, encrypt } from "@/lib/crypto/encryption";
import {
  getDb,
  hasDatabase,
  webhookDeliveries,
  webhookEndpoints,
} from "@/lib/db";

export type WebhookEvent =
  | "text.reportable"
  | "text.reported"
  | "text.report_failed"
  | "pixels.low";

const DELIVERY_TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 3;

export function generateWebhookSecret(): string {
  return `whsec_${randomBytes(24).toString("base64url")}`;
}

export function encryptWebhookSecret(secret: string): string {
  return encrypt(secret);
}

/**
 * Signature scheme mirrors Stripe's: the signed payload is
 * `<timestamp>.<body>`, so a captured request cannot be replayed later.
 */
export function signPayload(
  secret: string,
  body: string,
  timestampSeconds: number,
): string {
  return createHmac("sha256", secret)
    .update(`${timestampSeconds}.${body}`)
    .digest("hex");
}

/** Provided for receivers and for our own tests. */
export function verifySignature(input: {
  secret: string;
  body: string;
  timestampSeconds: number;
  signature: string;
  toleranceSeconds?: number;
}): boolean {
  const tolerance = input.toleranceSeconds ?? 300;
  const age = Math.abs(Date.now() / 1000 - input.timestampSeconds);
  if (age > tolerance) return false;

  const expected = signPayload(input.secret, input.body, input.timestampSeconds);
  const a = Buffer.from(expected);
  const b = Buffer.from(input.signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function deliver(
  url: string,
  secret: string,
  body: string,
): Promise<{ ok: boolean; statusCode?: number; error?: string }> {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signPayload(secret, body, timestamp);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DELIVERY_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Zaehlmarke-Signature": `t=${timestamp},v1=${signature}`,
        "User-Agent": "Zaehlmarke-Webhook/1.0",
      },
      body,
      signal: controller.signal,
    });

    return { ok: res.ok, statusCode: res.status };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Sends one event to every active endpoint of a site that subscribed to it.
 * Failures are recorded but never thrown — a broken customer endpoint must not
 * abort the cron run that triggered it.
 */
export async function dispatchWebhook(
  siteId: string,
  event: WebhookEvent,
  payload: Record<string, unknown>,
): Promise<number> {
  if (!hasDatabase()) return 0;
  const db = getDb();

  const endpoints = await db.query.webhookEndpoints.findMany({
    where: and(
      eq(webhookEndpoints.siteId, siteId),
      eq(webhookEndpoints.active, true),
    ),
  });

  const subscribed = endpoints.filter((e) => e.events.includes(event));
  if (subscribed.length === 0) return 0;

  const body = JSON.stringify({
    event,
    createdAt: new Date().toISOString(),
    data: payload,
  });

  let delivered = 0;

  for (const endpoint of subscribed) {
    let secret: string;
    try {
      secret = decrypt(endpoint.secretEncrypted);
    } catch {
      continue;
    }

    let attempts = 0;
    let result: Awaited<ReturnType<typeof deliver>> = {
      ok: false,
      error: "not attempted",
    };

    while (attempts < MAX_ATTEMPTS && !result.ok) {
      attempts += 1;
      result = await deliver(endpoint.url, secret, body);
      // Client errors are the receiver's fault and will not fix themselves.
      if (!result.ok && result.statusCode && result.statusCode < 500) break;
      if (!result.ok && attempts < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 500 * attempts));
      }
    }

    if (result.ok) delivered += 1;

    await db.insert(webhookDeliveries).values({
      endpointId: endpoint.id,
      event,
      payload: JSON.parse(body),
      status: result.ok ? "success" : "failed",
      statusCode: result.statusCode ?? null,
      attempts,
      lastError: result.ok ? null : (result.error ?? `HTTP ${result.statusCode}`),
      deliveredAt: result.ok ? new Date() : null,
    });
  }

  return delivered;
}
