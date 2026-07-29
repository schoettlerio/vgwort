import { describe, expect, it } from "vitest";

import { isLimitReachedForLength } from "./report";
import type { VgWortPixelOverview } from "./types";

function overview(
  years: Array<{ year: number; type?: string; state?: string }>,
): VgWortPixelOverview {
  return {
    state: "VALID",
    publicUID: "public-1",
    limitReachedInYear: years,
  } as VgWortPixelOverview;
}

describe("isLimitReachedForLength", () => {
  it("reports a standard text once the full limit is reached", () => {
    expect(
      isLimitReachedForLength(overview([{ year: 2026, type: "FULL_LIMIT" }]), 2000),
    ).toBe(true);
  });

  it("does not report a text below 1800 characters even at full limit", () => {
    expect(
      isLimitReachedForLength(overview([{ year: 2026, type: "FULL_LIMIT" }]), 1799),
    ).toBe(false);
  });

  it("requires 10000 characters when only the reduced limit is reached", () => {
    const reduced = overview([{ year: 2026, type: "REDUCED_LIMIT" }]);
    expect(isLimitReachedForLength(reduced, 9999)).toBe(false);
    expect(isLimitReachedForLength(reduced, 10000)).toBe(true);
  });

  it("treats NOT_SET as not reached", () => {
    expect(
      isLimitReachedForLength(overview([{ year: 2026, type: "NOT_SET" }]), 50000),
    ).toBe(false);
  });

  it("falls back to the state field when type is missing", () => {
    // The API has shipped both shapes; we must understand either.
    expect(
      isLimitReachedForLength(overview([{ year: 2026, state: "FULL_LIMIT" }]), 2000),
    ).toBe(true);
  });

  it("returns false when no year information is present", () => {
    expect(isLimitReachedForLength(overview([]), 50000)).toBe(false);
    expect(
      isLimitReachedForLength({ state: "VALID", publicUID: "x" } as VgWortPixelOverview, 50000),
    ).toBe(false);
  });

  it("accepts a full limit reached in any of several years", () => {
    expect(
      isLimitReachedForLength(
        overview([
          { year: 2025, type: "NOT_SET" },
          { year: 2026, type: "FULL_LIMIT" },
        ]),
        2000,
      ),
    ).toBe(true);
  });

  it("prefers the full limit when both are present for a long text", () => {
    expect(
      isLimitReachedForLength(
        overview([
          { year: 2025, type: "REDUCED_LIMIT" },
          { year: 2026, type: "FULL_LIMIT" },
        ]),
        2500,
      ),
    ).toBe(true);
  });
});
