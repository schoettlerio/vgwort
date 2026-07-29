import { describe, expect, it } from "vitest";

import {
  computeCharCount,
  contentToPlainText,
  deriveReportStatus,
  htmlToPlainText,
  meetsMinLength,
} from "./text";

describe("htmlToPlainText", () => {
  it("strips tags but keeps the readable text", () => {
    expect(htmlToPlainText("<p>Hallo <strong>Welt</strong></p>")).toBe(
      "Hallo Welt",
    );
  });

  it("drops script content entirely so it cannot inflate the count", () => {
    const plain = htmlToPlainText(
      "<p>Text</p><script>var geheim = 1;</script>",
    );
    expect(plain).not.toContain("geheim");
  });

  it("collapses runs of spaces and blank lines", () => {
    expect(htmlToPlainText("<p>a     b</p>")).toBe("a b");
  });

  it("decodes entities into real characters", () => {
    expect(htmlToPlainText("<p>M&uuml;nchen &amp; mehr</p>")).toBe(
      "München & mehr",
    );
  });

  it("does not leave escaped entities that would inflate the count", () => {
    // "Tom & Jerry" is 11 characters; "Tom &amp; Jerry" would be 15 and would
    // also be reported to the VG WORT in that broken form.
    expect(computeCharCount("<p>Tom &amp; Jerry</p>")).toBe(11);
  });

  it("does not double-decode a literally escaped entity", () => {
    expect(htmlToPlainText("<p>&amp;lt;</p>")).toBe("&lt;");
  });

  it("turns non-breaking spaces into normal spaces", () => {
    expect(htmlToPlainText("<p>a&nbsp;b</p>")).toBe("a b");
  });
});

describe("contentToPlainText", () => {
  it("leaves plain text untouched", () => {
    expect(contentToPlainText("Nur ein Satz.")).toBe("Nur ein Satz.");
  });

  it("detects HTML even when the flag is not set", () => {
    expect(contentToPlainText("<p>Inhalt</p>")).toBe("Inhalt");
  });

  it("returns an empty string for whitespace only", () => {
    expect(contentToPlainText("   \n  ")).toBe("");
  });
});

describe("character counting", () => {
  it("counts the plain text, not the markup", () => {
    const html = `<div class="a very long class attribute">Hallo</div>`;
    expect(computeCharCount(html)).toBe("Hallo".length);
  });

  it("recognises the 1800 character threshold exactly", () => {
    expect(meetsMinLength(1799)).toBe(false);
    expect(meetsMinLength(1800)).toBe(true);
  });
});

describe("deriveReportStatus", () => {
  it("marks texts below the minimum as too short", () => {
    expect(deriveReportStatus(1799)).toBe("too_short");
  });

  it("marks texts at or above the minimum as draft", () => {
    expect(deriveReportStatus(1800)).toBe("draft");
    expect(deriveReportStatus(50_000)).toBe("draft");
  });
});
