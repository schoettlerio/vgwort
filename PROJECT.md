Projekt-Briefing: VG-WORT-Autopilot (Standalone SaaS)
Anleitung: Diesen gesamten Text in einen neuen Ordner kopieren, z. B. als PROJECT.md oder AGENTS.md. Dann in Cursor einen neuen Agent mit diesem Ordner öffnen und schreiben: „Lies PROJECT.md und baue das MVP.“

1. Vision
Produktname: textzugeld.de: Zaehlmarke / MetisFlow / TextAusschuettung — 
Problem: Viele Autoren, Blogger und kleine Redaktionen kennen die VG-WORT-Textausschüttung nicht oder scheuen die technische Einrichtung (T.O.M., METIS-API, Zählmarken, Meldungen). Das offizielle WordPress-Plugin hilft nur WordPress-Nutzern.

Lösung: Eine unabhängige Web-Software (eigene Domain), die VG WORT CMS-neutral übernimmt:

Zählmarken bestellen und verwalten
Texte registrieren und Marken zuweisen
Zählpixel bereitstellen (Snippet oder Embed-Code)
Täglich prüfen, ob das Mindestzugriff-Limit erreicht ist
Automatisch bei VG WORT melden
Dashboard mit Status pro Text
Wichtig: Der Nutzer bleibt VG-WORT-Mitglied und rechtlich Urheber. Wir sind technischer Dienstleister, kein Ersatz für die VG WORT.

Abgrenzung zu papa.de: Dieses Projekt ist komplett neu — eigener Code, eigene Domain, Multi-Tenant-SaaS. papa.de dient nur als Referenz für bewährte VG-WORT-Logik (nicht kopieren, neu bauen).

2. Zielgruppe
Segment	Bedarf
Blogger
Snippet + Dashboard
Headless-CMS-Nutzer (Sanity, Contentful, Astro)
API + Webhook
Agenturen mit mehreren Kunden
Multi-Account, je Kunde eigener API-Key
Technisch unsichere Autoren
Geführtes Onboarding, klare Checkliste
3. Was der Nutzer selbst tun muss (nicht wegdiskutieren)
VG-WORT-Mitglied werden und Kartennummer erhalten
Im T.O.M.-Portal (METIS) eine Zähldomain registrieren (Form: xxxxxx.met.vgwort.de)
Im T.O.M.-Portal einen API-Key generieren und in unserer Software hinterlegen
Einen Zählpixel auf jeder gemeldeten Text-URL auslösen (via unser Snippet oder manuellem <img>)
Urheber des Textes sein (oder korrekte Beteiligten angeben)
Alles andere übernimmt die Software.

4. Kern-Workflow (fachlich)
1. Nutzer registriert sich bei uns
2. Nutzer legt "Site" an (Domain, API-Key, Zähldomain, Kartennummer)
3. Nutzer registriert Text (URL, Titel, Klartext/HTML)
   → Validierung: ≥ 1800 Zeichen Klartext
   → Zählmarke aus Pool zuweisen (oder bestellen)
   → Nutzer erhält Embed-Code / Snippet-Config
4. Besucher laden Seite → Pixel feuert → VG WORT zählt
5. Cron (täglich): Overview-API abfragen
   → limitReachedInYear: FULL_LIMIT / REDUCED_LIMIT?
   → Status: counting → reportable
6. Cron meldet reportable Texte via save-message
   → Status: reported
Limit-Logik (von VG WORT, nicht selbst zählen):

FULL_LIMIT + Text ≥ 1800 Zeichen → meldbar (Standard-Ausschüttung)
REDUCED_LIMIT + Text ≥ 10000 Zeichen → meldbar (reduzierte Ausschüttung)
Konkrete Mindest-Aufrufzahl kennt man nicht — nur VG WORT entscheidet via limitReachedInYear
5. VG-WORT-Technik (T.O.M. / METIS API)
Basis-URL: https://tom.vgwort.de

Authentifizierung: HTTP-Header api_key: <KEY> (niemals ins Frontend leaken)

Endpunkte:

Endpunkt	Methode	Zweck
/api/cms/status
GET
Health-Check, API-Key prüfen
/api/cms/metis/rest/pixel/v1.0/order
POST
Zählmarken bestellen { count: N }, max 100 pro Request
/api/cms/metis/rest/pixel/v1.0/overview
POST
Status abfragen { publicUIDs: [...] }
/api/cms/metis/rest/message/v1.0/save-message
POST
Text melden
/api/cms/ai-disclaimer
GET
KI-Erklärungstext (für Meldung)
Zählpixel im HTML:

<img
  src="https://{zaehldomain}/na/{publicCode}"
  width="1"
  height="1"
  alt=""
  style="border:0;width:1px;height:1px;"
/>
save-message Payload (vereinfacht):

{
  "privateidentificationid": "<privateCode>",
  "shorttext": "<Titel max 100 Zeichen>",
  "text": "<Klartext, nicht Base64>",
  "lyric": false,
  "participants": [],
  "involvement": "AUTHOR",
  "webranges": [{ "urls": ["https://example.com/artikel-slug"] }],
  "aiDisclaimerAnswer": true,
  "textLengthChanges": []
}
Overview-Antwort (relevant):

interface PixelOverview {
  state: string; // VALID | NOT_FOUND | NOT_OWNER | NOT_VALID
  publicUID: string;
  privateUID?: string;
  countStarted?: boolean;
  limitReachedInYear?: Array<{
    year: number;
    type?: string;  // FULL_LIMIT | REDUCED_LIMIT | NOT_SET | WITHOUT_LIMIT
    state?: string;
  }>;
  messageCreatedDate?: string | null; // gesetzt = bereits gemeldet
}
Konstanten:

const MIN_TEXT_LENGTH = 1800;      // Standard-Meldung
const LONG_TEXT_LENGTH = 10000;    // REDUCED_LIMIT
const OVERVIEW_BATCH_SIZE = 100;   // max publicUIDs pro Overview-Request
const AUTO_ORDER_BATCH = 50;       // Nachbestellung wenn Pool leer
6. MVP-Scope (Version 1.0)
Must-have

 Nutzer-Registrierung + Login (E-Mail/Passwort oder Magic Link)

 Site anlegen: Name, Website-URL, Zähldomain, VG-WORT-API-Key (verschlüsselt speichern), Kartennummer, ownInvolvement (Default: AUTHOR)

 Verbindungstest (T.O.M. status endpoint)

 Text anlegen: Titel, URL (canonical), Inhalt (HTML oder Plaintext)
Automatische Klartext-Extraktion + Zeichenzählung
Validierung ≥ 1800 Zeichen
Zählmarke zuweisen (Pool oder API-Bestellung)
Embed-Code anzeigen + Copy-Button

 JavaScript-Snippet (Alternative zum manuellen img):
Nutzer bindet ein Script ein
Script lädt Pixel basierend auf data-text-id oder URL-Matching

 Zählmarken-Pool pro Site (available / assigned)

 CSV-Import für manuell aus T.O.M. exportierte Marken (Fallback)

 Cron-Job: Overview sync + Auto-Meldung

 Dashboard: Texte mit Status (draft | counting | reportable | reported | rejected | too_short)

 Dry-Run-Modus (validiert, sendet nicht)

 DSGVO: Datenschutzerklärung, AVV-Hinweis (API-Keys = personenbezogene Zugangsdaten)
Nice-to-have (Phase 2)

 REST-API + API-Keys für Entwickler

 Webhook bei Publish (POST /webhooks/publish)

 Mehrere Autoren/Beteiligte pro Text

 Agentur-Modus: mehrere Sites unter einem Account

 E-Mail-Benachrichtigung: „Text X ist meldebereit / wurde gemeldet“

 WordPress-Plugin als Thin Client zu unserer API

 Stripe-Abo
Explizit nicht im MVP
Kein CMS / kein Editor
Keine eigene VG-WORT-Mitgliedschaft für Nutzer
Kein Ersatz für T.O.M.-Registrierung
Keine Garantie auf Ausschüttung
7. Tech-Stack (Empfehlung)
Frontend + Backend:  Next.js (App Router) — eine Codebase
Datenbank:           PostgreSQL (Neon / Supabase)
ORM:                 Drizzle
Auth:                NextAuth v5 oder Clerk
Hosting:             Vercel
Cron:                Vercel Cron (täglich 04:00)
Secrets:             API-Keys verschlüsselt at rest (AES-256-GCM, ENCRYPTION_KEY env)
Styling:             Tailwind CSS
E-Mail:              Resend (optional Phase 2)
Sprache UI: Deutsch
Code/Kommentare: Englisch (Variablen, Funktionen)

8. Datenmodell (MVP)
// users — Standard Auth
// id, email, name, createdAt
// sites — pro Nutzer eine oder mehrere Domains/Projekte
interface Site {
  id: string;
  userId: string;
  name: string;                    // "Mein Blog"
  websiteUrl: string;              // https://blog.example.de
  vgwortDomain: string;            // 123456.met.vgwort.de
  vgwortApiKeyEncrypted: string;   // verschlüsselt!
  vgwortCardNumber: string | null;
  ownInvolvement: "AUTHOR" | "TRANSLATOR" | "PUBLISHER" | "NO_PARTICIPATION";
  aiDisclaimerAnswer: boolean;     // default true (nicht KI-generiert)
  dryRun: boolean;                 // default true bis Nutzer explizit aktiviert
  createdAt: Date;
  updatedAt: Date;
}
// texts — meldbare Inhalte
interface Text {
  id: string;
  siteId: string;
  title: string;                   // max 100 für shorttext
  canonicalUrl: string;            // eindeutige URL des Textes
  contentHtml: string | null;      // optional
  contentPlain: string;            // für Meldung + Zeichenzählung
  charCount: number;
  // Zählmarke
  publicCode: string | null;
  privateCode: string | null;
  pixelDomain: string | null;
  // Status
  reportStatus: "draft" | "counting" | "reportable" | "reported" | "rejected" | "too_short";
  accessCheckedAt: Date | null;
  reportedAt: Date | null;
  reportError: string | null;
  messageCreatedDate: string | null;
  createdAt: Date;
  updatedAt: Date;
}
// pixel_pool — ungenutzte Marken pro Site
interface PixelPoolEntry {
  id: string;
  siteId: string;
  publicCode: string;
  privateCode: string;
  domain: string;
  status: "available" | "assigned";
  assignedTextId: string | null;
  assignedAt: Date | null;
  orderedAt: Date;
  createdAt: Date;
}
// audit_log — optional, für Support
interface AuditLog {
  id: string;
  siteId: string;
  action: string;
  metadata: json;
  createdAt: Date;
}
Unique Constraints:

(siteId, canonicalUrl) — ein Text pro URL pro Site
(siteId, publicCode) — keine doppelte Marke
9. API-Routen (intern + später public)
Dashboard (Server Actions / interne API)
POST   /api/sites                    Site anlegen
GET    /api/sites/:id                Site-Details
POST   /api/sites/:id/test           T.O.M. Verbindungstest
POST   /api/sites/:id/pixels/order   Marken bestellen
POST   /api/sites/:id/pixels/import  CSV importieren
POST   /api/sites/:id/texts          Text registrieren
GET    /api/sites/:id/texts          Liste
GET    /api/texts/:id                Detail + Embed-Code
POST   /api/texts/:id/assign         Marke zuweisen (manuell)
POST   /api/texts/:id/report         Einzelmeldung (manuell)
GET    /api/cron/sync-and-report     Cron (Bearer CRON_SECRET)
Public API (Phase 2)
POST   /v1/texts                     Text registrieren (API-Key Auth)
GET    /v1/texts/:id                 Status
GET    /v1/texts/:id/embed           Embed-Code
POST   /v1/webhooks/publish          Webhook für CMS
10. JavaScript-Snippet (MVP-Konzept)
Nutzer bindet einmal ein:

<script
  src="https://app.DEINE-DOMAIN.de/embed.js"
  data-site-id="SITE_UUID"
  defer
></script>
Variante A — URL-Matching: Script vergleicht window.location.href mit registrierten URLs, lädt passenden Pixel.

Variante B — data-Attribut: Nutzer setzt im HTML:

<div data-zaehlmarke-text-id="TEXT_UUID">...</div>
Script injiziert <img> mit korrektem publicCode.

Endpoint: GET /api/embed/:siteId/config liefert Mapping { url → publicCode, domain } (gecacht, kurze TTL).

11. Cron-Job-Logik
async function runDailyJob() {
  for (const site of activeSites) {
    const apiKey = decrypt(site.vgwortApiKeyEncrypted);
    // 1. Alle Texte mit Marke, status != reported
    const texts = await getTextsForSync(site.id);
    // 2. Overview in Batches à 100
    const overviews = await fetchPixelOverview(publicCodes, apiKey);
    // 3. Status aktualisieren
    for (const text of texts) {
      const overview = overviews.get(text.publicCode);
      if (overview.messageCreatedDate) {
        await setStatus(text.id, "reported");
      } else if (isLimitReached(overview, text.charCount)) {
        await setStatus(text.id, "reportable");
      } else {
        await setStatus(text.id, "counting");
      }
    }
    // 4. reportable Texte melden (wenn !site.dryRun)
    const reportable = await getReportable(site.id);
    for (const text of reportable) {
      if (site.dryRun) continue; // nur validieren
      await sendMessage(text, site, apiKey);
    }
  }
}
Zeitplan: täglich 04:00 UTC (0 4 * * *)

12. UI-Seiten (MVP)
Route	Inhalt
/
Landing Page (Problem, Lösung, Pricing-Platzhalter, CTA)
/login
Login
/register
Registrierung
/dashboard
Übersicht: Sites, Texte, Status-Zahlen
/dashboard/sites/new
Site-Onboarding-Wizard (4 Schritte)
/dashboard/sites/[id]
Site-Detail: Config, Pool, Verbindungstest
/dashboard/sites/[id]/texts
Text-Liste mit Filtern
/dashboard/sites/[id]/texts/new
Text anlegen
/dashboard/sites/[id]/texts/[textId]
Detail, Embed-Code, Status-Timeline
/docs
Einbindung: Snippet, manuelles img, FAQ
/datenschutz
Datenschutzerklärung
/impressum
Impressum
Onboarding-Wizard (4 Schritte)
VG-WORT-Checkliste — „Hast du Kartennummer + T.O.M.-Zugang?“ Links zu vgwort.de
API-Key + Zähldomain — Eingabe + Verbindungstest
Ersten Text registrieren — URL, Titel, Inhalt
Pixel einbinden — Embed-Code kopieren, Anleitung
13. Umgebungsvariablen (.env.example)
# App
NEXT_PUBLIC_SITE_URL=https://app.deine-domain.de
DATABASE_URL=postgresql://...
# Auth
AUTH_SECRET=
# oder CLERK_* / NEXTAUTH_*
# Cron
CRON_SECRET=
# Verschlüsselung für VG-WORT-API-Keys in DB
ENCRYPTION_KEY=   # 32 bytes base64, z.B. openssl rand -base64 32
# Optional
RESEND_API_KEY=
VGWORT_DRY_RUN=1  # globaler Default für neue Sites
Wichtig: VG-WORT-API-Keys liegen pro Site in der DB verschlüsselt, nicht in .env.

14. Sicherheit
VG-WORT-API-Keys niemals ans Frontend, niemals in Logs
Cron-Route mit Authorization: Bearer CRON_SECRET
Rate Limiting auf Auth + API
Jeder Request scoped auf userId → Site-Zugehörigkeit prüfen
Dry-Run Default an bis Nutzer Live-Meldung explizit aktiviert
Hinweis im UI: „Du meldest rechtlich selbst über deinen VG-WORT-Account“
15. Referenz-Implementierung (nur zum Nachschlagen)
In einem separaten Projekt (papa-de) existiert eine funktionierende Single-Tenant-Integration. Relevante Konzepte (nicht 1:1 kopieren):

Konzept	Referenz-Pfad in papa-de
API-Client
src/lib/vgwort/client.ts
Limit-Check + Sync
src/lib/vgwort/report.ts → syncAccessCounts(), isLimitReachedForLength()
Marken-Pool
src/lib/vgwort/assign.ts
Config/Konstanten
src/lib/vgwort/config.ts
Klartext-Extraktion
src/lib/vgwort/text.ts
Cron
src/app/api/cron/vgwort-report/route.ts
Admin-UI
src/components/admin/VgWortAdminPanel.tsx
Neu bauen: Multi-Tenancy, Auth, Site-Modell, Snippet, Landing Page, Verschlüsselung.

16. Phasen-Roadmap
Phase 0 — Setup (Tag 1)
Next.js-Projekt scaffolden
DB-Schema + Drizzle
Auth
Basis-Landing
Phase 1 — Kern (Woche 1–2)
Site CRUD + verschlüsselter API-Key
VG-WORT-Client (order, overview, save-message, status)
Text CRUD + Validierung
Marken-Pool + Zuweisung
Embed-Code-Generierung
Dashboard
Phase 2 — Automatisierung (Woche 3)
Cron sync + report
Dry-Run
CSV-Import
Snippet (embed.js)
Phase 3 — Go-to-Market (Woche 4+)
Docs/FAQ
Datenschutz/Impressum
Beta mit 3–5 Testnutzern
Public API
Stripe
17. Erste Aufgaben für den Agent
Bitte in dieser Reihenfolge abarbeiten:

Projekt scaffolden: Next.js 16, TypeScript, Tailwind, Drizzle, PostgreSQL
Datenmodell anlegen (users, sites, texts, pixel_pool)
Auth implementieren (Register, Login, Session)
VG-WORT-Client bauen (src/lib/vgwort/) — order, overview, save-message, healthCheck
API-Key-Verschlüsselung (encrypt/decrypt mit ENCRYPTION_KEY)
Site-Onboarding — Formular + Verbindungstest
Text anlegen — HTML→Plaintext, Zeichenzählung, Marke zuweisen
Embed-Code anzeigen
Dashboard — Status-Übersicht
Cron-Route — sync + report mit Dry-Run
Landing Page — kurz, deutsch, klar
.env.example + README
Qualitätsregeln:

Antworten/Kommentare auf Deutsch, Code auf Englisch
Keine Over-Engineering — MVP first
Dry-Run als Default
Alle VG-WORT-Calls serverseitig
18. Offene Produktentscheidungen (Agent soll Defaults setzen)
Frage	MVP-Default
Auth-Provider
NextAuth E-Mail/Passwort
Multi-Site pro User
Ja, ab MVP
Pricing
Erst kostenlos/Beta, Stripe später
Snippet vs. nur manuelles img
Beides anbieten
Name/Domain
Platzhalter zaehlmarke.app — später ersetzen
19. Disclaimer (Landing + AGB-Entwurf)
Diese Software unterstützt dich bei der technischen Einrichtung der VG-WORT-Textausschüttung. Sie ersetzt weder die Mitgliedschaft bei der VG WORT noch deren Entscheidungen über Ausschüttungen. Du bleibst für die Richtigkeit deiner Meldungen verantwortlich. API-Zugangsdaten werden verschlüsselt gespeichert.

20. Erfolgskriterien MVP

 Nutzer kann in < 15 Minuten Site + ersten Text einrichten

 Verbindungstest zu T.O.M. funktioniert

 Text ≥ 1800 Zeichen bekommt Zählmarke + Embed-Code

 Dry-Run-Cron aktualisiert Status ohne zu melden

 Live-Cron meldet reportable Texte erfolgreich

 Kein VG-WORT-API-Key im Client sichtbar
Startbefehl für den neuen Agent:

Lies diese Datei vollständig. Baue das MVP gemäß Abschnitt 17. Beginne mit Projekt-Setup und Datenmodell. Frage nach offenen Punkten nur, wenn du ohne Antwort blockiert bist. Kommunikation auf Deutsch, Code auf Englisch.

Ende des Briefings.