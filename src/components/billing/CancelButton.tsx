"use client";

import { useState } from "react";

import { Button } from "@/components/ui";

/**
 * Two-step cancellation required by § 312k BGB: the button leads to a
 * confirmation, and the result is displayed and confirmed immediately.
 */
export function CancelButton() {
  const [step, setStep] = useState<"idle" | "confirm" | "done">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function cancel() {
    setLoading(true);
    setError(null);

    const res = await fetch("/api/billing/cancel", { method: "POST" });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Kündigung fehlgeschlagen.");
      return;
    }

    const endsAt = data.endsAt
      ? new Date(data.endsAt).toLocaleDateString("de-DE")
      : null;

    setMessage(
      data.alreadyCancelled
        ? `Dein Abo ist bereits gekündigt${endsAt ? ` und läuft bis zum ${endsAt}` : ""}.`
        : `Kündigung bestätigt. Dein Zugang bleibt${endsAt ? ` bis zum ${endsAt}` : " bis zum Ende der Laufzeit"} bestehen. Eine Bestätigung geht dir per E-Mail zu.`,
    );
    setStep("done");
  }

  if (step === "done") {
    return (
      <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
        {message}
      </p>
    );
  }

  return (
    <div>
      {error && (
        <p className="mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {step === "idle" ? (
        <Button onClick={() => setStep("confirm")}>Verträge hier kündigen</Button>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="mb-4 text-sm text-slate-700">
            Möchtest du dein Abo wirklich kündigen? Der Zugang bleibt bis zum
            Ende der bereits bezahlten Laufzeit bestehen. Danach wechselst du
            automatisch in den Free-Tarif. Deine Daten bleiben erhalten.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={cancel}
              disabled={loading}
              className="bg-red-700 hover:bg-red-800"
            >
              {loading ? "Wird gekündigt …" : "Jetzt verbindlich kündigen"}
            </Button>
            <Button variant="secondary" onClick={() => setStep("idle")}>
              Abbrechen
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
