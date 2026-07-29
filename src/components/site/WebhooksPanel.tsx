"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button, Input, Label } from "@/components/ui";

const AVAILABLE_EVENTS = [
  { id: "text.reportable", label: "Text ist meldebereit" },
  { id: "text.reported", label: "Text wurde gemeldet" },
  { id: "text.report_failed", label: "Meldung fehlgeschlagen" },
  { id: "pixels.low", label: "Marken-Pool wird knapp" },
] as const;

export interface WebhookRow {
  id: string;
  url: string;
  events: string[];
  active: boolean;
}

export function WebhooksPanel({
  siteId,
  webhooks,
}: {
  siteId: string;
  webhooks: WebhookRow[];
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["text.reported"]);
  const [freshSecret, setFreshSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggleEvent(id: string) {
    setEvents((current) =>
      current.includes(id)
        ? current.filter((e) => e !== id)
        : [...current, id],
    );
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/sites/${siteId}/webhooks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, events }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Webhook konnte nicht angelegt werden.");
      return;
    }

    setFreshSecret(data.secret);
    setUrl("");
    router.refresh();
  }

  async function remove(hookId: string) {
    setLoading(true);
    await fetch(`/api/sites/${siteId}/webhooks/${hookId}`, {
      method: "DELETE",
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {freshSecret && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-3">
          <p className="mb-2 text-sm font-medium text-teal-900">
            Signatur-Secret — jetzt kopieren, es wird nicht erneut angezeigt.
          </p>
          <code className="block overflow-x-auto rounded bg-white p-2 text-xs">
            {freshSecret}
          </code>
          <p className="mt-2 text-xs text-teal-900">
            Prüfe damit den Header <code>X-Zaehlmarke-Signature</code> im Format{" "}
            <code>t=&lt;timestamp&gt;,v1=&lt;hmac&gt;</code>. Signiert wird{" "}
            <code>&lt;timestamp&gt;.&lt;body&gt;</code> per HMAC-SHA256.
          </p>
          <button
            type="button"
            onClick={() => setFreshSecret(null)}
            className="mt-2 text-xs text-teal-800 underline"
          >
            Verstanden, ausblenden
          </button>
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      {webhooks.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {webhooks.map((hook) => (
            <li
              key={hook.id}
              className="flex items-center justify-between gap-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{hook.url}</p>
                <p className="text-xs text-slate-500">
                  {hook.events.join(", ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove(hook.id)}
                disabled={loading}
                className="shrink-0 text-sm text-red-700 hover:underline disabled:opacity-50"
              >
                Entfernen
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={create} className="space-y-3">
        <div>
          <Label htmlFor="hook-url">Endpunkt-URL</Label>
          <Input
            id="hook-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/hooks/zaehlmarke"
            required
          />
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-medium text-slate-700">
            Ereignisse
          </legend>
          <div className="space-y-1">
            {AVAILABLE_EVENTS.map((event) => (
              <label
                key={event.id}
                className="flex items-center gap-2 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={events.includes(event.id)}
                  onChange={() => toggleEvent(event.id)}
                  className="rounded border-slate-300"
                />
                {event.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" disabled={loading || events.length === 0}>
          Webhook anlegen
        </Button>
      </form>
    </div>
  );
}
