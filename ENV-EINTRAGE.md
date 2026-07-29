# Was du eintragen musst — Checkliste

Secrets (`AUTH_SECRET`, `ENCRYPTION_KEY`, `CRON_SECRET`) sind **bereits in `.env.local` gesetzt**.

Du trägst nur noch **2 API-Werte** ein:

---

## 1. Neon — `DATABASE_URL`

| Schritt | Aktion |
|--------|--------|
| 1 | [neon.tech](https://neon.tech) → Login / Sign up |
| 2 | **New Project** → Name `zaehlmarke`, Region **Frankfurt** |
| 3 | **Connect** → Tab **Connection string** |
| 4 | Modus: **Pooled connection** wählen |
| 5 | String kopieren |
| 6 | In **`.env.local`** einfügen: `DATABASE_URL=postgresql://...` |
| 7 | Terminal: `npm run db:push` |
| 8 | Gleichen String in **Vercel** + **`.env.vercel.example`** (Referenz) |

**Prüfen:** `npm run env:check` → DATABASE_URL ✓

---

## 2. Resend — `RESEND_API_KEY`

| Schritt | Aktion |
|--------|--------|
| 1 | [resend.com](https://resend.com) → Sign up |
| 2 | **API Keys** → **Create API Key** |
| 3 | Key kopieren (`re_...`) |
| 4 | In **`.env.local`**: `RESEND_API_KEY=re_...` |
| 5 | **Domains** → `zaehlmarke.de` hinzufügen → DNS beim Registrar |
| 6 | Nach Verifizierung: gleichen Key in **Vercel** |

**Ohne Resend lokal:** App läuft, E-Mails nur in der Konsole.

---

## 3. Vercel — alle Variablen

Nach GitHub-Deploy:

1. [vercel.com](https://vercel.com) → Projekt → **Settings** → **Environment Variables**
2. Werte aus **`.env.vercel.example`** übernehmen (Secrets identisch zu `.env.local`)
3. `DATABASE_URL` + `RESEND_API_KEY` eintragen
4. Domain **zaehlmarke.de** unter **Settings → Domains**

---

## 4. VG-WORT (später im Dashboard, nicht in .env)

Das trägst du **in der App** pro Site ein, nicht in die `.env`:

| Was | Wo |
|-----|-----|
| METIS API-Key | Dashboard → Site anlegen |
| Zähldomain (`123456.met.vgwort.de`) | Dashboard → Site |
| Kartennummer | Dashboard → Site (optional) |

T.O.M.-Portal: [tom.vgwort.de](https://tom.vgwort.de)

---

## Befehle

```powershell
npm run env:check      # Zeigt, was noch fehlt
npm run env:secrets    # Neue Secrets generieren (nur bei Neuaufsetzen)
npm run db:push        # DB-Schema nach Neon (nach DATABASE_URL)
npm run dev            # Lokal starten
```

---

## Dateien

| Datei | Zweck |
|-------|--------|
| `.env.local` | Lokal — **hier eintragen** |
| `.env.vercel.example` | Vorlage für Vercel Copy-Paste |
| `.env.example` | Dokumentation / Neuaufsetzen |

Ausführliche Anleitung: [SETUP.md](./SETUP.md)
