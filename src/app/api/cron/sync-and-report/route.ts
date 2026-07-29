import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

import { pruneResetTokens } from "@/lib/auth/tokens";
import { pruneRateLimits } from "@/lib/rate-limit";
import { runDailyJob } from "@/lib/vgwort/report";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAuthorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;

  // Without a configured secret the route stays open only outside production,
  // so a missing env var cannot silently expose the job on a live deployment.
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!isAuthorised(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dryRunParam = searchParams.get("dryRun");

  // An explicit ?dryRun=0 must be able to override the global default,
  // otherwise a live run is impossible while VGWORT_DRY_RUN is set.
  const dryRun =
    dryRunParam === null
      ? process.env.VGWORT_DRY_RUN === "1"
      : dryRunParam === "1" || dryRunParam.toLowerCase() === "true";

  const startedAt = Date.now();
  const result = await runDailyJob({ dryRun });

  // Housekeeping is cheap and has to happen somewhere.
  await Promise.all([pruneRateLimits(), pruneResetTokens()]).catch(() => {});

  return NextResponse.json({
    ok: result.sitesFailed === 0,
    durationMs: Date.now() - startedAt,
    ...result,
  });
}
