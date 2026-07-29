"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Footer, DashboardHeader } from "@/components/layout/Header";
import { Button, Card, Input, Label, Textarea } from "@/components/ui";

const steps = [
  "VG-WORT Checkliste",
  "API-Key & Zähldomain",
  "Ersten Text registrieren",
  "Pixel einbinden",
];

export default function NewSiteWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [siteId, setSiteId] = useState("");
  const [textId, setTextId] = useState("");
  const [embedCode, setEmbedCode] = useState("");
  const [snippetCode, setSnippetCode] = useState("");
  const [testOk, setTestOk] = useState<boolean | null>(null);

  const [siteForm, setSiteForm] = useState({
    name: "",
    websiteUrl: "",
    vgwortDomain: "",
    vgwortApiKey: "",
    vgwortCardNumber: "",
  });

  const [textForm, setTextForm] = useState({
    title: "",
    canonicalUrl: "",
    content: "",
    isHtml: false,
  });

  async function createSite() {
    setLoading(true);
    setError("");
    const res = await fetch("/api/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...siteForm,
        ownInvolvement: "AUTHOR",
        aiDisclaimerAnswer: true,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Site konnte nicht erstellt werden");
      return;
    }
    setSiteId(data.site.id);
    setStep(2);
  }

  async function testConnection() {
    if (!siteId) return;
    setLoading(true);
    setError("");
    const res = await fetch(`/api/sites/${siteId}/test`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    setTestOk(data.ok);
    if (!data.ok) setError(data.message ?? "Verbindungstest fehlgeschlagen");
  }

  async function createText() {
    setLoading(true);
    setError("");
    const res = await fetch(`/api/sites/${siteId}/texts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(textForm),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Text konnte nicht erstellt werden");
      return;
    }
    setTextId(data.text.id);
    setEmbedCode(data.text.embedCode ?? "");
    setSnippetCode(data.text.snippetCode ?? "");
    setStep(3);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <h1 className="mb-2 text-2xl font-bold">Site einrichten</h1>
        <p className="mb-6 text-sm text-slate-600">
          Schritt {step + 1} von {steps.length}: {steps[step]}
        </p>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
        )}

        {step === 0 && (
          <Card className="space-y-4">
            <p className="text-sm text-slate-700">
              Bevor du startest, brauchst du:
            </p>
            <ul className="list-inside list-disc space-y-2 text-sm text-slate-600">
              <li>VG-WORT-Mitgliedschaft und Kartennummer</li>
              <li>
                Registrierte Zähldomain im{" "}
                <a
                  href="https://tom.vgwort.de"
                  className="text-teal-700 hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  T.O.M.-Portal
                </a>
              </li>
              <li>Generierten METIS API-Key</li>
            </ul>
            <Button onClick={() => setStep(1)}>Checkliste erfüllt — weiter</Button>
          </Card>
        )}

        {step === 1 && (
          <Card className="space-y-4">
            <div>
              <Label>Site-Name</Label>
              <Input
                value={siteForm.name}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, name: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Website-URL</Label>
              <Input
                value={siteForm.websiteUrl}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, websiteUrl: e.target.value })
                }
                placeholder="https://blog.example.de"
              />
            </div>
            <div>
              <Label>Zähldomain</Label>
              <Input
                value={siteForm.vgwortDomain}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, vgwortDomain: e.target.value })
                }
                placeholder="123456.met.vgwort.de"
              />
            </div>
            <div>
              <Label>VG-WORT API-Key</Label>
              <Input
                type="password"
                value={siteForm.vgwortApiKey}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, vgwortApiKey: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Kartennummer (optional)</Label>
              <Input
                value={siteForm.vgwortCardNumber}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, vgwortCardNumber: e.target.value })
                }
              />
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStep(0)}>
                Zurück
              </Button>
              <Button disabled={loading} onClick={createSite}>
                Site speichern
              </Button>
            </div>
          </Card>
        )}

        {step === 2 && (
          <Card className="space-y-4">
            <p className="text-sm text-slate-600">
              Verbindung testen und ersten Text anlegen.
            </p>
            <Button variant="secondary" disabled={loading} onClick={testConnection}>
              T.O.M. Verbindung testen
            </Button>
            {testOk === true && (
              <p className="text-sm text-green-700">Verbindung erfolgreich.</p>
            )}
            <div>
              <Label>Titel (max. 100 Zeichen)</Label>
              <Input
                value={textForm.title}
                onChange={(e) =>
                  setTextForm({ ...textForm, title: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Canonical URL</Label>
              <Input
                value={textForm.canonicalUrl}
                onChange={(e) =>
                  setTextForm({ ...textForm, canonicalUrl: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Inhalt (Plaintext oder HTML, min. 1800 Zeichen)</Label>
              <Textarea
                rows={10}
                value={textForm.content}
                onChange={(e) =>
                  setTextForm({ ...textForm, content: e.target.value })
                }
              />
              <p className="mt-1 text-xs text-slate-500">
                Zeichen: {textForm.content.length}
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={textForm.isHtml}
                onChange={(e) =>
                  setTextForm({ ...textForm, isHtml: e.target.checked })
                }
              />
              Inhalt ist HTML
            </label>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStep(1)}>
                Zurück
              </Button>
              <Button disabled={loading} onClick={createText}>
                Text registrieren
              </Button>
            </div>
          </Card>
        )}

        {step === 3 && (
          <Card className="space-y-4">
            <p className="text-sm text-slate-600">
              Binde den Pixel auf deiner Seite ein. Dry-Run ist standardmäßig
              aktiv — Meldungen werden erst nach expliziter Aktivierung gesendet.
            </p>
            {embedCode && (
              <div>
                <Label>Manuelles img-Tag</Label>
                <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">
                  {embedCode}
                </pre>
              </div>
            )}
            {snippetCode && (
              <div>
                <Label>JavaScript-Snippet</Label>
                <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">
                  {snippetCode}
                </pre>
              </div>
            )}
            <p className="text-xs text-slate-500">
              Alternativ:{" "}
              <code>{`data-zaehlmarke-text-id="${textId}"`}</code> im HTML
              setzen.
            </p>
            <div className="flex gap-2">
              <Button
                onClick={() => router.push(`/dashboard/sites/${siteId}`)}
              >
                Zur Site
              </Button>
              <Link
                href="/docs"
                className="inline-flex items-center rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Einbindungs-Docs
              </Link>
            </div>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
}
