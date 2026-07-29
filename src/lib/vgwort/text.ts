import sanitizeHtml from "sanitize-html";

import { VGWORT_MIN_TEXT_LENGTH } from "./config";

/**
 * sanitize-html re-escapes its output, so stripping tags leaves entities like
 * `&amp;` behind. Left in place they would be reported to the VG WORT verbatim
 * and would inflate the character count (five characters instead of one).
 *
 * `&amp;` is decoded last so that `&amp;lt;` yields `&lt;` and not `<`.
 */
function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

export function htmlToPlainText(html: string): string {
  const cleaned = sanitizeHtml(html, {
    allowedTags: [],
    allowedAttributes: {},
  });

  return decodeEntities(cleaned)
    // Non-breaking spaces survive sanitising as U+00A0 and would not be
    // collapsed by the whitespace rule below.
    .replace(/ /g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function contentToPlainText(
  content: string,
  isHtml?: boolean,
): string {
  const trimmed = content.trim();
  if (!trimmed) return "";
  if (isHtml || looksLikeHtml(trimmed)) {
    return htmlToPlainText(trimmed);
  }
  return trimmed;
}

function looksLikeHtml(text: string): boolean {
  return /<[a-z][\s\S]*>/i.test(text);
}

export function computeCharCount(content: string, isHtml?: boolean): number {
  return contentToPlainText(content, isHtml).length;
}

export function meetsMinLength(charCount: number): boolean {
  return charCount >= VGWORT_MIN_TEXT_LENGTH;
}

export function deriveReportStatus(charCount: number): "draft" | "too_short" {
  return charCount >= VGWORT_MIN_TEXT_LENGTH ? "draft" : "too_short";
}
