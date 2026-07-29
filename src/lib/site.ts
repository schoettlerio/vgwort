export const SITE_NAME = "Zaehlmarke.de";
export const SITE_SHORT_NAME = "Zaehlmarke";
export const SITE_TITLE = "Zaehlmarke.de — Textausschüttung auf Autopilot";
export const SITE_DESCRIPTION =
  "CMS-neutrale Textausschüttung für VG-WORT-Mitglieder: Zählmarken verwalten, Pixel einbinden, Limits prüfen und automatisch melden — für WordPress, Headless CMS und statische Sites.";
export const SITE_TAGLINE = "Textausschüttung auf Autopilot";
export const SITE_SUBTITLE = "Unabhängiger Dienst für VG-WORT-Mitglieder";
export const SITE_HERO_SUBLINE =
  "Zählmarken, Pixel, Limit-Check und Meldung — CMS-neutral. Für WordPress, Headless CMS und statische Sites.";

export const THEME_COLOR = "#0f766e";
export const BACKGROUND_COLOR = "#f8fafc";

export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "https://zaehlmarke.de"
  ).replace(/\/$/, "");
}
