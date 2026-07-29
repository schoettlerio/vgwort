import { NextResponse } from "next/server";

import { PlanLimitError } from "@/lib/billing/subscription";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(error: unknown) {
  // 402 lets the client show an upgrade prompt instead of a generic failure.
  if (error instanceof PlanLimitError) {
    return NextResponse.json(
      {
        error: error.message,
        code: "plan_limit",
        plan: error.planId,
        limit: error.limitKey,
      },
      { status: 402 },
    );
  }

  const message = error instanceof Error ? error.message : "Unknown error";
  if (message === "Unauthorized" || message === "Nicht angemeldet") {
    return jsonError(message, 401);
  }
  if (message === "Site not found" || message === "Text not found") {
    return jsonError(message, 404);
  }
  if (message === "Rate limit exceeded") {
    return jsonError("Zu viele Versuche. Bitte warte einen Moment.", 429);
  }
  return jsonError(message, 400);
}
