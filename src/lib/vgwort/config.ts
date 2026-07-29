export const VGWORT_BASE_URL = "https://tom.vgwort.de";
export const VGWORT_MIN_TEXT_LENGTH = 1800;
export const VGWORT_LONG_TEXT_LENGTH = 10000;
export const OVERVIEW_BATCH_SIZE = 100;
export const AUTO_ORDER_BATCH = 50;
export const MAX_ORDER_PER_REQUEST = 100;

/** Warn the site owner once the free pool drops to this many marks. */
export const PIXEL_POOL_LOW_THRESHOLD = 5;

/**
 * Minimum accesses the VG WORT requires, published with the METIS reform of
 * 2025-05-24. Shown to users as an orientation only — whether a text actually
 * qualifies is decided solely by `limitReachedInYear` from the API.
 */
export const VGWORT_MIN_ACCESSES = 1500;
export const VGWORT_MIN_ACCESSES_LONG_TEXT = 375;

export function isDefaultDryRun(): boolean {
  const value = process.env.VGWORT_DRY_RUN;
  return value === "1" || value?.toLowerCase() === "true";
}

export function buildAuthHeaders(apiKey: string): Record<string, string> {
  return { api_key: apiKey };
}
