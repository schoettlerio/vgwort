#!/usr/bin/env node
/**
 * Prüft .env.local und zeigt, welche Werte noch fehlen.
 * Usage: npm run env:check
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

const envPath = resolve(process.cwd(), ".env.local");

if (!existsSync(envPath)) {
  console.error("❌ .env.local fehlt. Kopiere .env.example nach .env.local");
  process.exit(1);
}

const raw = readFileSync(envPath, "utf8");
const env = Object.fromEntries(
  raw
    .split("\n")
    .filter((line) => line.trim() && !line.trim().startsWith("#"))
    .map((line) => {
      const i = line.indexOf("=");
      if (i === -1) return [line.trim(), ""];
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }),
);

const groups = [
  {
    title: "Basis (Pflicht)",
    entries: [
      { key: "AUTH_SECRET", hint: "npm run env:secrets" },
      { key: "ENCRYPTION_KEY", hint: "npm run env:secrets" },
      { key: "CRON_SECRET", hint: "npm run env:secrets" },
      { key: "NEXT_PUBLIC_SITE_URL", hint: "http://localhost:3000" },
      { key: "AUTH_URL", hint: "http://localhost:3000" },
      {
        key: "DATABASE_URL",
        hint: "Neon → Connect → Pooled connection (siehe ENV-EINTRAGE.md)",
      },
    ],
  },
  {
    title: "E-Mail (optional lokal, Pflicht in Produktion)",
    entries: [
      {
        key: "RESEND_API_KEY",
        hint: "Resend → API Keys. Ohne Key landen Mails in der Konsole.",
        optional: true,
      },
      {
        key: "EMAIL_FROM",
        hint: 'Format: "Zaehlmarke.de <noreply@deine-domain.de>"',
        optional: true,
      },
    ],
  },
  {
    title: "Stripe (nötig für kostenpflichtige Tarife)",
    entries: [
      {
        key: "STRIPE_SECRET_KEY",
        hint: "Stripe → Entwickler → API-Schlüssel (sk_...)",
        optional: true,
      },
      {
        key: "STRIPE_WEBHOOK_SECRET",
        hint: "stripe listen --forward-to localhost:3000/api/billing/webhook",
        optional: true,
      },
      { key: "STRIPE_PRICE_SOLO_MONTH", hint: "Preis-ID 4,90 € / Monat", optional: true },
      { key: "STRIPE_PRICE_SOLO_YEAR", hint: "Preis-ID 39 € / Jahr", optional: true },
      { key: "STRIPE_PRICE_PRO_MONTH", hint: "Preis-ID 9,90 € / Monat", optional: true },
      { key: "STRIPE_PRICE_PRO_YEAR", hint: "Preis-ID 99 € / Jahr", optional: true },
      { key: "STRIPE_PRICE_AGENCY_MONTH", hint: "Preis-ID 24,90 € / Monat", optional: true },
      { key: "STRIPE_PRICE_AGENCY_YEAR", hint: "Preis-ID 249 € / Jahr", optional: true },
    ],
  },
];

console.log("\n🔍 Zaehlmarke.de — Env-Check (.env.local)\n");

let present = 0;
let missing = 0;
let optionalMissing = 0;

for (const group of groups) {
  console.log(`  ${group.title}`);
  for (const { key, hint, optional } of group.entries) {
    if (env[key]) {
      console.log(`    ✅ ${key}`);
      present++;
    } else if (optional) {
      console.log(`    ⚠️  ${key} — fehlt (${hint})`);
      optionalMissing++;
    } else {
      console.log(`    ❌ ${key} — ${hint}`);
      missing++;
    }
  }
  console.log("");
}

console.log(`  ${present} gesetzt, ${missing} Pflichtwerte fehlen, ${optionalMissing} optional offen\n`);

if (missing === 0) {
  console.log("✅ Alle Pflicht-Variablen gesetzt. Weiter mit: npm run db:push && npm run dev");
  if (optionalMissing > 0) {
    console.log("   Ohne Stripe-Werte laufen nur der Free-Tarif und der Dry-Run.\n");
  } else {
    console.log("");
  }
} else {
  console.log(`⏳ Noch ${missing} Pflicht-Wert(e) eintragen → siehe ENV-EINTRAGE.md\n`);
  process.exitCode = 1;
}
