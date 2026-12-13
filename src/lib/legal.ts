/** Central legal copy — not legal advice; have a lawyer review before launch. */

/**
 * Operator details appearing in Impressum, AGB, Widerruf and AVV.
 * Übernommen von schoettler.io/impressum.
 */
export const OPERATOR = {
  legalName: "Michael Schöttler",
  businessName: "schoettler.io | kreatives digitales Marketing",
  street: "Straße der Jungen Pioniere 70",
  city: "16767 Leegebruch",
  country: "Deutschland",
  email: "post@schoettler.io",
  phone: "+49 160 5562876",
  vatId: "DE434468232",
  legalForm: "Einzelunternehmen",
  register: "Kein Eintrag im Handelsregister (Einzelunternehmen)",
  represented: "Michael Schöttler",
} as const;

/** True while any field still carries a bracketed placeholder. */
export const OPERATOR_INCOMPLETE = Object.values(OPERATOR).some((value) =>
  value.startsWith("["),
);

/**
 * Flip to true once a lawyer has signed off on AGB, Widerruf, AVV and
 * Datenschutz. Until then the pages carry an operator note — but only outside
 * production, so customers never see a draft warning on a live site.
 */
export const LEGAL_REVIEWED = false;

export const LEGAL_DRAFT_NOTICE =
  "Diese Texte sind Entwürfe und ersetzen keine Rechtsberatung. Lass sie vor dem Livegang anwaltlich prüfen und setze anschließend LEGAL_REVIEWED in src/lib/legal.ts auf true. Dieser Hinweis erscheint nur in der Entwicklung, nicht auf der Live-Seite.";

/** Whether the operator note should be rendered on legal pages. */
export function showLegalDraftNotice(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return OPERATOR_INCOMPLETE || !LEGAL_REVIEWED;
}

/** Third parties that process customer data on our behalf (Art. 28 DSGVO). */
export const SUB_PROCESSORS = [
  {
    name: "Vercel Inc.",
    purpose: "Hosting der Anwendung",
    location: "USA / EU-Region",
    safeguard: "EU-Standardvertragsklauseln",
  },
  {
    name: "Neon Inc.",
    purpose: "Datenbank (PostgreSQL)",
    location: "EU (Frankfurt)",
    safeguard: "Verarbeitung innerhalb der EU",
  },
  {
    name: "Resend (Plus Five Five, Inc.)",
    purpose: "Versand von Transaktions-E-Mails",
    location: "USA",
    safeguard: "EU-Standardvertragsklauseln",
  },
  {
    name: "Stripe Payments Europe, Ltd.",
    purpose: "Zahlungsabwicklung und Rechnungsstellung",
    location: "Irland",
    safeguard: "Verarbeitung innerhalb der EU",
  },
] as const;

export const VG_WORT_LEGAL_NAME =
  "Verwertungsgesellschaft WORT (VG WORT), Rechtsfähiger Verein kraft Verleihung";

export const NON_AFFILIATION_SHORT =
  "Zaehlmarke.de steht in keiner Verbindung zur VG WORT und ist kein offizielles Angebot der Verwertungsgesellschaft WORT.";

export const NON_AFFILIATION_FULL = `${NON_AFFILIATION_SHORT} Wir sind ein unabhängiger, technischer Dienstleister. Die VG WORT unterstützt, befürwortet oder betreibt dieses Produkt nicht.`;

export const TRADEMARK_NOTICE =
  "„VG WORT“, „VG-WORT“, „T.O.M.“ und „METIS“ sind Bezeichnungen der Verwertungsgesellschaft WORT. Alle genannten Marken und Namen sind Eigentum ihrer jeweiligen Inhaber. Ihre Nennung dient ausschließlich der sachlichen Beschreibung der Kompatibilität und des Verwendungszwecks (beschreibende bzw. informative Nutzung).";

export const SERVICE_DISCLAIMER =
  "Diese Software unterstützt dich bei der technischen Einrichtung der Textausschüttung über dein eigenes VG-WORT-Konto. Sie ersetzt weder die Mitgliedschaft bei der VG WORT noch deren Entscheidungen über Ausschüttungen. Du bleibst für die Richtigkeit deiner Meldungen verantwortlich. API-Zugangsdaten werden verschlüsselt gespeichert.";

export const RESPONSIBILITY_NOTICE =
  "Du bleibst VG-WORT-Mitglied und Urheber. Du meldest rechtlich über deinen eigenen Account und bist für die Richtigkeit deiner Meldungen verantwortlich.";
