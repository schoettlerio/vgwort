"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui";

export function TextActions({
  textId,
  siteId,
  hasPixel,
  isReported,
}: {
  textId: string;
  siteId: string;
  hasPixel: boolean;
  isReported: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function assignPixel() {
    setLoading(true);
    setMessage(null);
    const res = await fetch(`/api/texts/${textId}/assign`, { method: "POST" });
    const data = await res.json();
    setLoading(false);

    setMessage(
      res.ok
        ? { ok: true, text: "Zählmarke zugewiesen." }
        : { ok: false, text: data.error ?? "Zuweisung fehlgeschlagen." },
    );
    router.refresh();
  }

  async function reportNow() {
    setLoading(true);
    setMessage(null);
    const res = await fetch(`/api/texts/${textId}/report`, { method: "POST" });
    const data = await res.json();
    setLoading(false);

    if (data.result?.dryRun) {
      setMessage({
        ok: true,
        text: "Dry-Run: Die Meldung wurde geprüft, aber nicht gesendet.",
      });
    } else if (data.result?.ok) {
      setMessage({ ok: true, text: "Text erfolgreich gemeldet." });
    } else {
      setMessage({
        ok: false,
        text: data.result?.error ?? data.error ?? "Meldung fehlgeschlagen.",
      });
    }
    router.refresh();
  }

  async function remove() {
    setLoading(true);
    const res = await fetch(`/api/texts/${textId}`, { method: "DELETE" });
    if (res.ok) {
      router.push(`/dashboard/sites/${siteId}/texts`);
      return;
    }
    const data = await res.json();
    setLoading(false);
    setMessage({ ok: false, text: data.error ?? "Löschen fehlgeschlagen." });
  }

  return (
    <div className="space-y-3">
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
        {!hasPixel && (
          <Button variant="secondary" disabled={loading} onClick={assignPixel}>
            Marke zuweisen
          </Button>
        )}
        {!isReported && (
          <Button disabled={loading} onClick={reportNow}>
            Jetzt melden
          </Button>
        )}
        {confirmDelete ? (
          <>
            <Button
              disabled={loading}
              onClick={remove}
              className="bg-red-700 hover:bg-red-800"
            >
              Wirklich löschen
            </Button>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Abbrechen
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
            Text löschen
          </Button>
        )}
      </div>
    </div>
  );
}
