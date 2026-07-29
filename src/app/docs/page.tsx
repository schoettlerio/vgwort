import type { Metadata } from "next";
import Link from "next/link";

import { Footer, SiteHeader } from "@/components/layout/Header";
import { Card } from "@/components/ui";
import {
  VGWORT_LONG_TEXT_LENGTH,
  VGWORT_MIN_ACCESSES,
  VGWORT_MIN_ACCESSES_LONG_TEXT,
  VGWORT_MIN_TEXT_LENGTH,
} from "@/lib/vgwort/config";
import { getAppBaseUrl } from "@/lib/vgwort/embed";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Docs — ${SITE_NAME}`,
  description:
    "Zählpixel einbinden, REST-API nutzen, Webhooks empfangen und häufige Fragen.",
};

export default function DocsPage() {
  const baseUrl = getAppBaseUrl();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="mb-6 text-3xl font-bold">Einbindung und API</h1>

        <div className="space-y-8">
          <Card>
            <h2 className="mb-3 font-semibold">JavaScript-Snippet (empfohlen)</h2>
            <p className="mb-3 text-sm text-slate-600">
              Einmal pro Site einbinden. Das Skript vergleicht die aktuelle URL
              mit deinen registrierten Texten und lädt den passenden Pixel.
            </p>
            <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">{`<script src="${baseUrl}/embed.js" data-site-id="DEINE-SITE-UUID" defer></script>`}</pre>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Manuelles img-Tag</h2>
            <p className="mb-3 text-sm text-slate-600">
              Wenn du kein JavaScript einbinden willst. Den fertigen Code
              findest du auf der Detailseite jedes Texts.
            </p>
            <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">{`<img src="https://123456.met.vgwort.de/na/OEFFENTLICHER-CODE" width="1" height="1" alt="" style="border:0;width:1px;height:1px;" />`}</pre>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">data-Attribut</h2>
            <p className="mb-3 text-sm text-slate-600">
              Nützlich, wenn deine URLs sich unterscheiden, etwa durch
              Parameter.
            </p>
            <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">{`<div data-zaehlmarke-text-id="TEXT-UUID">...</div>`}</pre>
          </Card>

          <Card>
            <h2 className="mb-2 font-semibold">REST-API</h2>
            <p className="mb-3 text-sm text-slate-600">
              Ab dem Pro-Tarif. Schlüssel legst du in der Site-Detailseite an.
              Authentifizierung per Bearer-Token.
            </p>

            <h3 className="mt-4 mb-1 text-sm font-medium">
              Text registrieren und Marke zuweisen
            </h3>
            <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">{`curl -X POST ${baseUrl}/api/v1/texts \\
  -H "Authorization: Bearer zm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Mein Artikel",
    "url": "https://example.de/mein-artikel",
    "content": "<p>Der vollständige Text …</p>",
    "isHtml": true
  }'`}</pre>
            <p className="mt-2 text-xs text-slate-500">
              Der Aufruf ist idempotent: Dieselbe URL zweimal zu senden legt
              keinen zweiten Text an und verbraucht keine zweite Zählmarke.
            </p>

            <h3 className="mt-4 mb-1 text-sm font-medium">Status abfragen</h3>
            <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">{`curl ${baseUrl}/api/v1/texts/TEXT-UUID \\
  -H "Authorization: Bearer zm_live_..."`}</pre>

            <p className="mt-4 text-xs text-slate-500">
              Antwortcodes: 401 ungültiger Schlüssel, 402 Tarifgrenze erreicht,
              422 Validierungsfehler, 429 zu viele Anfragen (120 pro Minute).
            </p>
          </Card>

          <Card>
            <h2 className="mb-2 font-semibold">Webhooks</h2>
            <p className="mb-3 text-sm text-slate-600">
              Im Agentur-Tarif. Wir senden ein POST an deinen Endpunkt, sobald
              ein Text meldebereit ist, gemeldet wurde, eine Meldung fehlschlug
              oder der Marken-Pool knapp wird.
            </p>
            <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">{`POST https://dein-endpunkt.de/hooks
X-Zaehlmarke-Signature: t=1767225600,v1=<hmac-sha256>

{
  "event": "text.reported",
  "createdAt": "2026-07-29T04:00:00.000Z",
  "data": { "textId": "…", "title": "…", "url": "…" }
}`}</pre>
            <h3 className="mt-4 mb-1 text-sm font-medium">Signatur prüfen</h3>
            <p className="mb-2 text-sm text-slate-600">
              Signiert wird die Zeichenkette{" "}
              <code>&lt;timestamp&gt;.&lt;body&gt;</code> per HMAC-SHA256 mit
              deinem Secret. Der Zeitstempel ist Teil der Signatur, damit ein
              mitgeschnittener Aufruf später nicht erneut abgespielt werden
              kann. Verwirf Anfragen, die älter als fünf Minuten sind.
            </p>
            <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">{`const [t, v1] = header.split(",").map(p => p.split("=")[1]);
const expected = crypto
  .createHmac("sha256", secret)
  .update(\`\${t}.\${rawBody}\`)
  .digest("hex");
// Zeitgleich vergleichen, z. B. mit crypto.timingSafeEqual`}</pre>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Häufige Fragen</h2>
            <dl className="space-y-4 text-sm text-slate-700">
              <div>
                <dt className="font-medium">Was muss ich selbst tun?</dt>
                <dd>
                  VG-WORT-Mitglied werden, im T.O.M.-Portal eine Zähldomain und
                  einen API-Schlüssel anlegen und den Pixel auf jeder gemeldeten
                  URL ausliefern. Den Rest übernehmen wir.
                </dd>
              </div>
              <div>
                <dt className="font-medium">Wann ist ein Text meldebereit?</dt>
                <dd>
                  Wenn die VG WORT meldet, dass das Zugriffslimit erreicht ist.
                  Als Orientierung nennt sie rund{" "}
                  {VGWORT_MIN_ACCESSES.toLocaleString("de-DE")} Zugriffe im
                  Jahr, bei Texten ab{" "}
                  {VGWORT_LONG_TEXT_LENGTH.toLocaleString("de-DE")} Zeichen nur{" "}
                  {VGWORT_MIN_ACCESSES_LONG_TEXT.toLocaleString("de-DE")}.
                  Entscheidend ist allein die Antwort der VG WORT, die wir
                  täglich abfragen.
                </dd>
              </div>
              <div>
                <dt className="font-medium">Wie lang muss ein Text sein?</dt>
                <dd>
                  Mindestens {VGWORT_MIN_TEXT_LENGTH.toLocaleString("de-DE")}{" "}
                  Zeichen Klartext. Wir zählen den Text ohne HTML-Markup, so wie
                  die VG WORT es tut.
                </dd>
              </div>
              <div>
                <dt className="font-medium">Brauche ich eine ISSN?</dt>
                <dd>
                  Für Texte ab{" "}
                  {VGWORT_LONG_TEXT_LENGTH.toLocaleString("de-DE")} Zeichen ja.
                  Das kommt aus der METIS-Reform. Wir weisen dich beim Anlegen
                  darauf hin, blockieren aber nicht.
                </dd>
              </div>
              <div>
                <dt className="font-medium">Was ist Dry-Run?</dt>
                <dd>
                  Der Status-Abgleich läuft, aber es wird nichts gemeldet. So
                  siehst du erst, was passieren würde. Neue Sites starten immer
                  im Dry-Run.
                </dd>
              </div>
              <div>
                <dt className="font-medium">Funktioniert das mit WordPress?</dt>
                <dd>
                  Ja. Dashboard und Snippet funktionieren mit jedem CMS,
                  WordPress eingeschlossen. Ein eigenes Plugin ist geplant und
                  wird dieselbe API nutzen.
                </dd>
              </div>
              <div>
                <dt className="font-medium">Was kostet das?</dt>
                <dd>
                  Der Free-Tarif ist dauerhaft kostenlos und umfasst zehn Texte.
                  Danach staffelt sich der Preis nach Textzahl. Details auf der{" "}
                  <Link href="/preise" className="text-teal-700 hover:underline">
                    Preisseite
                  </Link>
                  .
                </dd>
              </div>
            </dl>
          </Card>

          <p className="text-sm">
            <Link href="/register" className="text-teal-700 hover:underline">
              Kostenlos starten →
            </Link>
            {" · "}
            <Link href="/preise" className="text-teal-700 hover:underline">
              Preise ansehen →
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
