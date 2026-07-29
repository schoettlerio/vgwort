"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button, Label } from "@/components/ui";

type Message = { ok: boolean; text: string } | null;

export function SiteActions({
  siteId,
  dryRun,
  csvImportAllowed,
}: {
  siteId: string;
  dryRun: boolean;
  csvImportAllowed: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function call(
    path: string,
    init: RequestInit,
    onOk: (data: Record<string, unknown>) => string,
  ) {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(path, init);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Aktion fehlgeschlagen");
      setMessage({ ok: true, text: onOk(data) });
      // Server component holds the real numbers; refresh rather than guess.
      router.refresh();
    } catch (error) {
      setMessage({ ok: false, text: (error as Error).message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {message && (
        <p
          className={
            message.ok
              ? "rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900"
              : "rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
          }
        >
          {message.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={loading}
          onClick={() =>
            call(
              `/api/sites/${siteId}/test`,
              { method: "POST" },
              (data) => String(data.message),
            )
          }
        >
          Verbindung testen
        </Button>

        <Button
          variant="secondary"
          disabled={loading}
          onClick={() =>
            call(
              `/api/sites/${siteId}/pixels/order`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ count: 50 }),
              },
              (data) => `${data.stored} Zählmarken bestellt.`,
            )
          }
        >
          50 Marken bestellen
        </Button>

        <Button
          variant="secondary"
          disabled={loading}
          onClick={() =>
            call(
              `/api/sites/${siteId}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ dryRun: !dryRun }),
              },
              () =>
                dryRun
                  ? "Dry-Run deaktiviert. Meldungen gehen ab jetzt live an die VG WORT."
                  : "Dry-Run aktiviert. Es werden keine Meldungen mehr gesendet.",
            )
          }
        >
          Dry-Run {dryRun ? "deaktivieren" : "aktivieren"}
        </Button>
      </div>

      <div>
        <Label htmlFor="csv">CSV-Import (publicCode, privateCode, Domain)</Label>
        {csvImportAllowed ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const csv = String(new FormData(form).get("csv") ?? "");
              void call(
                `/api/sites/${siteId}/pixels/import`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ csv }),
                },
                (data) => `${data.imported} Marken importiert.`,
              ).then(() => form.reset());
            }}
          >
            <textarea
              id="csv"
              name="csv"
              rows={4}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              placeholder="publicCode,privateCode,123456.met.vgwort.de"
            />
            <Button
              type="submit"
              variant="secondary"
              className="mt-2"
              disabled={loading}
            >
              CSV importieren
            </Button>
          </form>
        ) : (
          <p className="mt-1 text-sm text-slate-500">
            Der CSV-Import ist ab dem Solo-Tarif verfügbar.
          </p>
        )}
      </div>
    </div>
  );
}
