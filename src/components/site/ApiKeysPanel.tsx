"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button, Input, Label } from "@/components/ui";

export interface ApiKeyRow {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: Date | null;
  createdAt: Date;
}

export function ApiKeysPanel({
  siteId,
  keys,
}: {
  siteId: string;
  keys: ApiKeyRow[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/sites/${siteId}/keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Schlüssel konnte nicht erstellt werden.");
      return;
    }

    setFreshKey(data.key);
    setName("");
    router.refresh();
  }

  async function revoke(keyId: string) {
    setLoading(true);
    await fetch(`/api/sites/${siteId}/keys/${keyId}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {freshKey && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-3">
          <p className="mb-2 text-sm font-medium text-teal-900">
            Kopiere den Schlüssel jetzt. Er wird nie wieder angezeigt.
          </p>
          <code className="block overflow-x-auto rounded bg-white p-2 text-xs">
            {freshKey}
          </code>
          <button
            type="button"
            onClick={() => setFreshKey(null)}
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

      {keys.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {keys.map((key) => (
            <li
              key={key.id}
              className="flex items-center justify-between gap-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{key.name}</p>
                <p className="text-xs text-slate-500">
                  {key.keyPrefix}… ·{" "}
                  {key.lastUsedAt
                    ? `zuletzt genutzt ${new Date(key.lastUsedAt).toLocaleDateString("de-DE")}`
                    : "noch nie genutzt"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => revoke(key.id)}
                disabled={loading}
                className="shrink-0 text-sm text-red-700 hover:underline disabled:opacity-50"
              >
                Widerrufen
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={create} className="flex items-end gap-2">
        <div className="flex-1">
          <Label htmlFor="key-name">Name für neuen Schlüssel</Label>
          <Input
            id="key-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z. B. Produktions-CMS"
            required
            maxLength={60}
          />
        </div>
        <Button type="submit" disabled={loading || name.trim().length === 0}>
          Erstellen
        </Button>
      </form>
    </div>
  );
}
