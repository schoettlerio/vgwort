import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export const EMAIL_FROM =
  process.env.EMAIL_FROM ?? "Zaehlmarke.de <noreply@zaehlmarke.de>";

export function getBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  if (!resend) {
    // Local development without a Resend key: log instead of failing.
    console.log(
      `[dev] Email to ${input.to} — ${input.subject}\n${stripTags(input.html)}`,
    );
    return;
  }

  const result = await resend.emails.send({
    from: EMAIL_FROM,
    to: input.to,
    subject: input.subject,
    html: input.html,
  });

  if (result.error) {
    throw new Error(`E-Mail-Versand fehlgeschlagen: ${result.error.message}`);
  }
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Shared shell so every mail looks the same and stays readable in plain clients. */
export function renderEmail(input: {
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const button =
    input.ctaLabel && input.ctaUrl
      ? `<p style="margin:24px 0;">
           <a href="${input.ctaUrl}"
              style="background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;display:inline-block;font-weight:600;">
             ${escapeHtml(input.ctaLabel)}
           </a>
         </p>
         <p style="font-size:12px;color:#64748b;">
           Falls der Button nicht funktioniert, kopiere diesen Link:<br>
           <span style="word-break:break-all;">${input.ctaUrl}</span>
         </p>`
      : "";

  return `<!doctype html>
<html lang="de">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:32px;">
    <p style="margin:0 0 24px;font-weight:700;color:#115e59;font-size:18px;">Zaehlmarke.de</p>
    <h1 style="margin:0 0 16px;font-size:20px;">${escapeHtml(input.heading)}</h1>
    <div style="font-size:15px;line-height:1.6;color:#334155;">${input.bodyHtml}</div>
    ${button}
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;">
    <p style="font-size:12px;color:#64748b;margin:0;">
      ${input.footerNote ? `${escapeHtml(input.footerNote)}<br><br>` : ""}
      Zaehlmarke.de steht in keiner Verbindung zur VG WORT.
    </p>
  </div>
</body>
</html>`;
}

export const emailTemplates = {
  verifyAddress(url: string) {
    return {
      subject: "E-Mail bestätigen — Zaehlmarke.de",
      html: renderEmail({
        heading: "Willkommen bei Zaehlmarke.de",
        bodyHtml:
          "<p>Bitte bestätige deine E-Mail-Adresse, dann kannst du dich anmelden und deine erste Site einrichten.</p>",
        ctaLabel: "E-Mail bestätigen",
        ctaUrl: url,
        footerNote: "Der Link ist 24 Stunden gültig.",
      }),
    };
  },

  magicLink(url: string) {
    return {
      subject: "Dein Login-Link — Zaehlmarke.de",
      html: renderEmail({
        heading: "Anmelden ohne Passwort",
        bodyHtml: "<p>Klicke auf den Button, um dich anzumelden.</p>",
        ctaLabel: "Jetzt anmelden",
        ctaUrl: url,
        footerNote: "Der Link ist 15 Minuten gültig.",
      }),
    };
  },

  passwordReset(url: string) {
    return {
      subject: "Passwort zurücksetzen — Zaehlmarke.de",
      html: renderEmail({
        heading: "Neues Passwort setzen",
        bodyHtml:
          "<p>Du hast ein neues Passwort angefordert. Über den Button kannst du es setzen.</p><p>Wenn du das nicht warst, ignoriere diese E-Mail. Dein Passwort bleibt dann unverändert.</p>",
        ctaLabel: "Passwort zurücksetzen",
        ctaUrl: url,
        footerNote: "Der Link ist 60 Minuten gültig und nur einmal nutzbar.",
      }),
    };
  },

  textReportable(input: { title: string; url: string; dashboardUrl: string }) {
    return {
      subject: `Meldebereit: ${input.title}`,
      html: renderEmail({
        heading: "Ein Text hat das Zugriffslimit erreicht",
        bodyHtml: `<p><strong>${escapeHtml(input.title)}</strong> hat genug Zugriffe für eine Meldung.</p>
                   <p style="color:#64748b;font-size:13px;">${escapeHtml(input.url)}</p>
                   <p>Läuft die Site im Live-Modus, meldet der nächste Lauf den Text automatisch. Im Dry-Run musst du die Meldung selbst auslösen.</p>`,
        ctaLabel: "Im Dashboard ansehen",
        ctaUrl: input.dashboardUrl,
      }),
    };
  },

  textReported(input: { title: string; url: string; dashboardUrl: string }) {
    return {
      subject: `Gemeldet: ${input.title}`,
      html: renderEmail({
        heading: "Meldung an die VG WORT übermittelt",
        bodyHtml: `<p><strong>${escapeHtml(input.title)}</strong> wurde erfolgreich gemeldet.</p>
                   <p style="color:#64748b;font-size:13px;">${escapeHtml(input.url)}</p>
                   <p>Über die Ausschüttung entscheidet allein die VG WORT.</p>`,
        ctaLabel: "Im Dashboard ansehen",
        ctaUrl: input.dashboardUrl,
      }),
    };
  },

  reportFailed(input: { title: string; error: string; dashboardUrl: string }) {
    return {
      subject: `Meldung fehlgeschlagen: ${input.title}`,
      html: renderEmail({
        heading: "Eine Meldung ist fehlgeschlagen",
        bodyHtml: `<p><strong>${escapeHtml(input.title)}</strong> konnte nicht gemeldet werden.</p>
                   <p style="background:#fef2f2;border-radius:8px;padding:12px;color:#991b1b;font-size:13px;">${escapeHtml(input.error)}</p>
                   <p>Der nächste Lauf versucht es erneut. Bleibt der Fehler bestehen, prüfe API-Key und Textdaten.</p>`,
        ctaLabel: "Fehler ansehen",
        ctaUrl: input.dashboardUrl,
      }),
    };
  },

  pixelsLow(input: { siteName: string; remaining: number; siteUrl: string }) {
    return {
      subject: `Zählmarken werden knapp: ${input.siteName}`,
      html: renderEmail({
        heading: "Der Marken-Pool leert sich",
        bodyHtml: `<p>Für <strong>${escapeHtml(input.siteName)}</strong> sind noch ${input.remaining} Zählmarken frei.</p>
                   <p>Neue Texte bekommen erst dann eine Marke, wenn welche verfügbar sind. Bestelle rechtzeitig nach.</p>`,
        ctaLabel: "Marken nachbestellen",
        ctaUrl: input.siteUrl,
      }),
    };
  },
};
