# Schritt-für-Schritt: Zaehlmarke.de live bringen

Komplette Anleitung von lokalem Setup bis Production auf **zaehlmarke.de**.

---

## Übersicht — was du brauchst

| Dienst | Zweck | Kosten (Stand Beta) |
|--------|--------|---------------------|
| [Neon](https://neon.tech) | PostgreSQL-Datenbank | Free Tier reicht |
| [Resend](https://resend.com) | E-Mail (Registrierung, Magic Link) | Free Tier (~100/Tag) |
| [Vercel](https://vercel.com) | Hosting + Cron | Free Tier reicht |
| Domain **zaehlmarke.de** | Bereits gekauft ✓ | — |
| [VG WORT T.O.M.](https://tom.vgwort.de) | Zählmarken + Meldungen | Mitgliedschaft nötig |

---

## Phase 1 — Projekt lokal vorbereiten (10 Min.)

### 1.1 Dependencies installieren

```powershell
cd C:\Users\servi\Downloads\vgwort
npm install
```

### 1.2 Environment-Datei anlegen

```powershell
Copy-Item .env.example .env.local
```

### 1.3 Secrets generieren

```powershell
npm run env:secrets
```

Ausgabe in `.env.local` eintragen:

- `AUTH_SECRET=...`
- `ENCRYPTION_KEY=...`
- `CRON_SECRET=...`

**Wichtig:** `ENCRYPTION_KEY` niemals nachträglich ändern, sobald Nutzer VG-WORT-API-Keys gespeichert haben — sonst sind die Keys unlesbar.

### 1.4 Lokale URLs setzen (in `.env.local`)

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
AUTH_URL=http://localhost:3000
VGWORT_DRY_RUN=1
EMAIL_FROM=Zaehlmarke.de <noreply@zaehlmarke.de>
```

`DATABASE_URL` und `RESEND_API_KEY` kommen in Phase 2 und 3.

---

## Phase 2 — Neon PostgreSQL (15 Min.)

### 2.1 Account & Projekt

1. Gehe zu [https://neon.tech](https://neon.tech) → Sign up (GitHub reicht).
2. **New Project** → Name z. B. `zaehlmarke`.
3. Region: **Frankfurt (eu-central-1)** — nah an DE-Nutzern.
4. PostgreSQL-Version: Default (16) ist OK.

### 2.2 Connection String kopieren

1. Im Neon-Dashboard: **Dashboard** → dein Projekt.
2. **Connect** → Tab **Connection string**.
3. Wähle **Pooled connection** (empfohlen für Serverless/Vercel).
4. Kopiere den String, z. B.:

   ```
   postgresql://neondb_owner:XXXX@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```

### 2.3 In `.env.local` eintragen

```env
DATABASE_URL=postgresql://neondb_owner:...@ep-....neon.tech/neondb?sslmode=require
```

### 2.4 Schema in die DB pushen

```powershell
npm run db:push
```

Erfolg = Tabellen `users`, `sites`, `texts`, `pixel_pool`, … sind angelegt.

Optional — DB im Browser ansehen:

```powershell
npm run db:studio
```

---

## Phase 3 — Resend E-Mail (20 Min.)

Ohne Resend: Registrierung speichert User, aber Bestätigungs-Mails gehen nur in die Konsole (Dev-Modus).

### 3.1 Account

1. [https://resend.com](https://resend.com) → Sign up.
2. **API Keys** → **Create API Key** → Name `zaehlmarke-local` → kopieren.

In `.env.local`:

```env
RESEND_API_KEY=re_xxxxxxxx
```

### 3.2 Domain verifizieren (für Production)

1. Resend → **Domains** → **Add Domain** → `zaehlmarke.de`.
2. Resend zeigt DNS-Einträge (meist TXT + DKIM CNAME/ MX optional).
3. Bei deinem Domain-Registrar (wo du zaehlmarke.de gekauft hast):
   - DNS-Zone öffnen
   - Einträge exakt wie bei Resend anlegen
4. In Resend auf **Verify** warten (5 Min. – 48 h).

Erst nach Verifizierung funktionieren Mails von `noreply@zaehlmarke.de`.

**Lokal testen ohne Domain:** Resend erlaubt Test-Mails nur an deine Account-E-Mail — für echte Beta reicht Domain-Verifizierung.

---

## Phase 4 — Lokal testen (5 Min.)

```powershell
npm run dev
```

Browser: [http://localhost:3000](http://localhost:3000)

Checkliste:

- [ ] Landing Page lädt (Zaehlmarke.de)
- [ ] `/register` — Konto anlegen → E-Mail (Resend oder Konsole)
- [ ] E-Mail-Link klicken → `/login` → anmelden
- [ ] `/dashboard` — Wizard: Site + VG-WORT-Key (Dry-Run)

Cron manuell testen (PowerShell):

```powershell
$secret = "DEIN_CRON_SECRET_AUS_ENV"
Invoke-WebRequest -Uri "http://localhost:3000/api/cron/sync-and-report?dryRun=1" -Headers @{ Authorization = "Bearer $secret" }
```

---

## Phase 5 — Vercel Deployment (20 Min.)

### 5.1 GitHub Repository

Falls noch nicht geschehen:

```powershell
git init
git add .
git commit -m "Initial Zaehlmarke.de MVP"
```

Repo auf GitHub erstellen und pushen (GitHub Desktop oder CLI).

### 5.2 Vercel-Projekt

1. [https://vercel.com](https://vercel.com) → Login mit GitHub.
2. **Add New…** → **Project** → Repository `vgwort` importieren.
3. Framework: **Next.js** (auto-erkannt).
4. **Environment Variables** — alle aus `.env.example` eintragen:

| Variable | Wert (Production) |
|----------|-------------------|
| `NEXT_PUBLIC_SITE_URL` | `https://zaehlmarke.de` |
| `AUTH_URL` | `https://zaehlmarke.de` |
| `DATABASE_URL` | Neon Connection String (Pooled) |
| `AUTH_SECRET` | gleicher Wert wie lokal **oder** neu generieren |
| `ENCRYPTION_KEY` | **gleicher Wert wie lokal** (wichtig!) |
| `CRON_SECRET` | neu oder gleich — geheim halten |
| `RESEND_API_KEY` | Resend Production Key |
| `EMAIL_FROM` | `Zaehlmarke.de <noreply@zaehlmarke.de>` |
| `VGWORT_DRY_RUN` | `1` (bis Beta-Ende) |

5. **Deploy** klicken.

### 5.3 Domain zaehlmarke.de verbinden

1. Vercel → dein Projekt → **Settings** → **Domains**.
2. **Add** → `zaehlmarke.de` und optional `www.zaehlmarke.de`.
3. Vercel zeigt DNS-Einträge:
   - **A Record** `@` → `76.76.21.21` (Vercel IP, kann variieren — Vercel-Wert nutzen!)
   - **CNAME** `www` → `cname.vercel-dns.com`
4. Beim Domain-Registrar DNS setzen.
5. Warten bis Vercel **Valid** anzeigt (SSL automatisch).

### 5.4 Cron Job

Bereits konfiguriert in `vercel.json`:

- Pfad: `/api/cron/sync-and-report`
- Zeit: täglich **04:00 UTC** (05:00/06:00 DE je nach Sommerzeit)

Vercel Pro/Hobby: Cron läuft auf Production-Deployment. `CRON_SECRET` muss in Vercel gesetzt sein — Vercel sendet `Authorization: Bearer …` automatisch bei Cron-Invokes.

Manuell testen (nach Deploy):

```powershell
Invoke-WebRequest -Uri "https://zaehlmarke.de/api/cron/sync-and-report?dryRun=1" -Headers @{ Authorization = "Bearer DEIN_CRON_SECRET" }
```

---

## Phase 6 — Go-Live Checkliste

- [ ] Neon: DB erreichbar, `db:push` auf Production-DB einmalig ausgeführt (lokal mit Production-`DATABASE_URL` oder Vercel Build Hook)
- [ ] Resend: Domain `zaehlmarke.de` verifiziert
- [ ] Vercel: alle Env-Variablen gesetzt
- [ ] DNS: `zaehlmarke.de` → Vercel
- [ ] HTTPS funktioniert
- [ ] Registrierung + Login End-to-End
- [ ] Site-Wizard + T.O.M. Verbindungstest mit echtem VG-WORT-Key
- [ ] Dry-Run aktiv (`VGWORT_DRY_RUN=1`) bis du bewusst Live-Meldung pro Site aktivierst
- [ ] Impressum/Datenschutz: Platzhalter in `/impressum` und `/datenschutz` mit echten Betreiberdaten ersetzen

---

## Env-Variablen Referenz

| Variable | Pflicht | Beschreibung |
|----------|---------|--------------|
| `NEXT_PUBLIC_SITE_URL` | Ja | Öffentliche URL (OG-Tags, Embed-Snippet) |
| `DATABASE_URL` | Ja* | Neon PostgreSQL (*ohne DB nur Landing, kein Login) |
| `AUTH_SECRET` | Ja | NextAuth Session-Verschlüsselung |
| `AUTH_URL` | Ja | Callback-URL für Auth |
| `ENCRYPTION_KEY` | Ja | AES-256 für VG-WORT-API-Keys in DB |
| `CRON_SECRET` | Ja (Prod) | Schützt `/api/cron/sync-and-report` |
| `RESEND_API_KEY` | Empfohlen | E-Mail-Versand |
| `EMAIL_FROM` | Empfohlen | Absender (Domain bei Resend verifiziert) |
| `VGWORT_DRY_RUN` | Nein | Default `1` = keine Live-Meldungen |

---

## Häufige Probleme

**Auth-Fehler „server configuration“**  
→ `AUTH_SECRET` fehlt oder Server nicht neu gestartet nach `.env.local`-Änderung.

**Magic Link funktioniert nicht**  
→ `DATABASE_URL` muss gesetzt sein (E-Mail-Provider braucht DB-Adapter).

**Registrierung, keine E-Mail**  
→ `RESEND_API_KEY` fehlt oder Domain nicht verifiziert — Konsole prüfen (`npm run dev`).

**Cron 401**  
→ `Authorization: Bearer CRON_SECRET` Header fehlt oder falscher Wert.

**VG-WORT-Keys nach Deploy unlesbar**  
→ `ENCRYPTION_KEY` in Vercel ≠ lokal — muss identisch sein.

---

## Nächste Schritte nach Setup

1. Eigenes VG-WORT-Konto: [tom.vgwort.de](https://tom.vgwort.de) — Zähldomain + API-Key
2. Erste Site im Dashboard anlegen
3. Text registrieren → Embed-Code auf deiner Seite einbinden
4. Wenn Limits erreicht: Dry-Run in Site-Einstellungen deaktivieren

Fragen? Siehe auch [PROJECT.md](./PROJECT.md) und [README.md](./README.md).
