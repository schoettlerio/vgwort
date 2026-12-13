# Zaehlmarke.de — Textausschüttung auf Autopilot

CMS-neutrale SaaS für VG-WORT-Mitglieder: Zählmarken bestellen und verwalten, Zählpixel
ausliefern, Status täglich abgleichen und meldebereite Texte automatisch melden.

**Hinweis:** Zaehlmarke.de steht in keiner Verbindung zur VG WORT und ist kein offizielles
Angebot der Verwertungsgesellschaft WORT.

Siehe [PROJECT.md](./PROJECT.md) für das ursprüngliche Produkt-Briefing.

## Stack

- Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS 4
- PostgreSQL (Neon) + Drizzle ORM
- NextAuth v5 (Passwort + Magic Link via Resend)
- Stripe für Abos, Rechnungen und Umsatzsteuer
- Vercel Cron für den täglichen Abgleich
- Vitest für die Kernlogik

## Setup

1. **Abhängigkeiten**

   ```bash
   npm install
   ```

2. **Umgebungsvariablen**

   ```bash
   cp .env.example .env.local
   npm run env:secrets
   npm run env:check
   ```

   `env:check` zeigt, was noch fehlt. Pflicht sind nur die Basiswerte plus `DATABASE_URL`.
   Ohne Stripe-Werte läuft die App vollständig, aber ausschließlich im Free-Tarif.

3. **Datenbankschema**

   ```bash
   npm run db:push
   ```

4. **Entwicklung**

   ```bash
   npm run dev
   ```

## Tarife

Die Preise stehen an genau einer Stelle: [`src/lib/billing/plans.ts`](./src/lib/billing/plans.ts).
Preisseite, Checkout, Limits und AGB lesen alle von dort.

| Tarif | Pro Jahr | Pro Monat | Texte | Sites | Extras |
|---|---|---|---|---|---|
| Free | 0 € | 0 € | 10 | 1 | Autopilot, Snippet |
| Solo | 39 € | 4,90 € | 50 | 1 | + E-Mails, CSV-Import |
| Pro | 99 € | 9,90 € | 250 | 3 | + REST-API |
| Agentur | 249 € | 24,90 € | ∞ | ∞ | + Webhooks, Prio-Support |

Alle Preise sind Endpreise inklusive 19 % USt. Grundlage der Kalkulation: Die VG WORT
schüttete 2025 rund 19,73 € pro gemeldetem Text aus, Tendenz fallend
(2022: 43,86 € · 2023: 33,34 € · 2024: 25,05 €). Der Preis bleibt damit in jedem Tarif
unter 5 % dessen, was ein voll ausgelasteter Account einnimmt.

### Stripe einrichten

1. Produkte und Preise anlegen — **Steuerverhalten „inklusive"**, sonst weicht der
   berechnete Betrag von der Preisseite ab.
2. Preis-IDs in `.env.local` eintragen (siehe `.env.example`).
3. Stripe Tax aktivieren und unter „Öffentliche Unternehmensdaten" die AGB-URL setzen.
   Ohne sie schlägt die Widerrufs-Zustimmung im Checkout fehl.
4. Webhook auf `/api/billing/webhook` zeigen lassen.

   ```bash
   stripe listen --forward-to localhost:3000/api/billing/webhook
   ```

## Befehle

| Befehl | Beschreibung |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Production-Build |
| `npm test` | Vitest einmalig |
| `npm run test:watch` | Vitest im Watch-Modus |
| `npm run typecheck` | TypeScript ohne Emit |
| `npm run lint` | ESLint |
| `npm run db:push` | Schema nach Neon pushen |
| `npm run db:studio` | Drizzle Studio |
| `npm run env:secrets` | AUTH_SECRET, ENCRYPTION_KEY, CRON_SECRET erzeugen |
| `npm run env:check` | Fehlende Umgebungsvariablen anzeigen |

## Cron

Läuft täglich um 04:00 UTC über `vercel.json`. Manuell testen:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron/sync-and-report?dryRun=1"
```

`?dryRun=0` erzwingt einen Live-Lauf, auch wenn `VGWORT_DRY_RUN=1` gesetzt ist.
Jeder Lauf wird in `cron_runs` protokolliert. Ein Fehler bei einer Site bricht die
übrigen nicht ab.

## Öffentliche API

Ab dem Pro-Tarif, Authentifizierung per `Authorization: Bearer zm_live_…`.

| Route | Zweck |
|---|---|
| `POST /api/v1/texts` | Text registrieren, Marke zuweisen (idempotent auf der URL) |
| `GET /api/v1/texts` | Texte der Site auflisten |
| `GET /api/v1/texts/:id` | Status und Embed-Code |

Webhooks (Agentur-Tarif) werden mit HMAC-SHA256 über `<timestamp>.<body>` signiert und
im Header `X-Zaehlmarke-Signature` ausgeliefert. Details unter `/docs`.

## Sicherheit

- VG-WORT-API-Schlüssel und Webhook-Secrets: AES-256-GCM verschlüsselt, nie im Frontend.
- Passwörter: bcrypt, Cost 12.
- API-Schlüssel: nur als SHA-256-Hash gespeichert, Klartext genau einmal sichtbar.
- Rate-Limiting datenbankgestützt auf Login, Registrierung, Passwort-Reset und API.
- Cron-Route über `CRON_SECRET` mit zeitkonstantem Vergleich.
- Jeder Zugriff ist auf die Site des angemeldeten Nutzers eingeschränkt, sowohl in den
  Routen als auch in den Server-Komponenten. Der Proxy ist reiner Komfort.

## Vor dem Livegang

- [x] Anbieterdaten in [`src/lib/legal.ts`](./src/lib/legal.ts) (`OPERATOR`) eingetragen
      (Michael Schöttler, schoettler.io | kreatives digitales Marketing).
- [ ] AGB, Widerruf, AVV und Datenschutz anwaltlich prüfen lassen. Danach `LEGAL_REVIEWED`
      in `src/lib/legal.ts` auf `true` setzen. Der Entwurfshinweis erscheint ohnehin nur
      in der Entwicklung, nie auf der Live-Seite.
- [ ] Absenderdomain bei Resend verifizieren, sonst wird keine E-Mail zugestellt.
      `EMAIL_FROM` muss zu einer dort verifizierten Domain passen.
- [ ] Stripe von Test- auf Live-Schlüssel umstellen.
- [ ] `VGWORT_DRY_RUN` erst abschalten, wenn ein Dry-Run-Lauf sauber durchgelaufen ist.

Kein Hinweis auf die EU-Plattform zur Online-Streitbeilegung: Sie wurde zum 20.07.2025
eingestellt (VO (EU) 2024/3228), ein verbliebener Verweis ist inzwischen selbst
abmahnfähig.
