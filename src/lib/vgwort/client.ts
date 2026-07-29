import {
  VGWORT_BASE_URL,
  buildAuthHeaders,
} from "./config";
import {
  type OrderPixelResult,
  type VgWortMessagePayload,
  type VgWortMessageResult,
  type VgWortPixelOverview,
  VgWortError,
} from "./types";

const ENDPOINTS = {
  status: "/api/cms/status",
  orderPixel: "/api/cms/metis/rest/pixel/v1.0/order",
  pixelOverview: "/api/cms/metis/rest/pixel/v1.0/overview",
  saveMessage: "/api/cms/metis/rest/message/v1.0/save-message",
  aiDisclaimer: "/api/cms/ai-disclaimer",
} as const;

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_RETRIES = 2;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function vgWortFetch(
  apiKey: string,
  path: string,
  init: RequestInit,
  attempt = 0,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${VGWORT_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        ...buildAuthHeaders(apiKey),
        "Content-Type": "application/json",
        Accept: "application/json",
        ...init.headers,
      },
      cache: "no-store",
    });

    if (res.status >= 500 && attempt < MAX_RETRIES) {
      await delay(500 * (attempt + 1));
      return vgWortFetch(apiKey, path, init, attempt + 1);
    }

    if (res.status === 401 || res.status === 403) {
      throw new VgWortError(
        "VG-WORT authentication failed (invalid or missing API key).",
      );
    }

    return res;
  } catch (error) {
    if (error instanceof VgWortError) throw error;
    if (attempt < MAX_RETRIES) {
      await delay(500 * (attempt + 1));
      return vgWortFetch(apiKey, path, init, attempt + 1);
    }
    throw new VgWortError(
      `VG-WORT request failed: ${(error as Error).message}`,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function healthCheck(apiKey: string): Promise<boolean> {
  try {
    const res = await vgWortFetch(apiKey, ENDPOINTS.status, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function orderPixels(
  apiKey: string,
  count: number,
): Promise<OrderPixelResult> {
  if (!Number.isInteger(count) || count < 1) {
    throw new VgWortError("Pixel order count must be >= 1.");
  }

  const res = await vgWortFetch(apiKey, ENDPOINTS.orderPixel, {
    method: "POST",
    body: JSON.stringify({ count }),
  });

  const data = (await res.json().catch(() => null)) as
    | (Partial<OrderPixelResult> & {
        errorcode?: number;
        errormsg?: string;
        maxOrder?: number;
      })
    | null;

  if (!res.ok || !data?.pixels) {
    throw new VgWortError(
      data?.errormsg ?? `Pixel order failed (HTTP ${res.status}).`,
      data?.errorcode,
      data?.maxOrder,
    );
  }

  return {
    domain: data.domain ?? "",
    orderDateTime: data.orderDateTime ?? "",
    pixels: data.pixels,
  };
}

export async function fetchPixelOverview(
  apiKey: string,
  publicIds: string[],
): Promise<VgWortPixelOverview[]> {
  if (publicIds.length === 0) return [];

  const res = await vgWortFetch(apiKey, ENDPOINTS.pixelOverview, {
    method: "POST",
    body: JSON.stringify({ publicUIDs: publicIds }),
  });

  if (!res.ok) {
    throw new VgWortError(
      `Pixel overview fetch failed (HTTP ${res.status}).`,
    );
  }

  const data = (await res.json().catch(() => null)) as
    | { pixels?: VgWortPixelOverview[] }
    | null;

  return data?.pixels ?? [];
}

export async function sendMessage(
  apiKey: string,
  payload: VgWortMessagePayload,
): Promise<VgWortMessageResult> {
  const body = {
    privateidentificationid: payload.privateIdentificationId,
    shorttext: payload.shortText.slice(0, 100),
    text: payload.plainText,
    lyric: false,
    participants: payload.participants.map((p) => ({
      firstName: p.firstName ?? null,
      surName: p.surName ?? null,
      cardNumber: p.cardNumber ?? null,
      involvement: p.involvement,
    })),
    involvement: payload.ownInvolvement ?? "NO_PARTICIPATION",
    webranges: payload.urls.length > 0 ? [{ urls: payload.urls }] : [],
    aiDisclaimerAnswer: payload.aiDisclaimerAnswer,
    textLengthChanges: [],
  };

  const res = await vgWortFetch(apiKey, ENDPOINTS.saveMessage, {
    method: "POST",
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => null)) as
    | {
        createdDate?: string;
        errorField?: string;
        message?: string | { errorcode?: number; errormsg?: string };
      }
    | null;

  if (res.ok && data?.createdDate) {
    return { ok: true, createdDate: data.createdDate };
  }

  let errorMessage = `Report failed (HTTP ${res.status}).`;
  let errorCode: number | undefined;

  if (data) {
    if (typeof data.message === "string") {
      errorMessage = data.errorField
        ? `${data.errorField}: ${data.message}`
        : data.message;
    } else if (data.message?.errormsg) {
      errorMessage = data.message.errormsg;
      errorCode = data.message.errorcode;
    }
  }

  return { ok: false, errorCode: errorCode ?? res.status, errorMessage };
}
