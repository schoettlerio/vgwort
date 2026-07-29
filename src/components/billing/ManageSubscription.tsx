"use client";

import { useState } from "react";

import { Button } from "@/components/ui";

export function ManageSubscription() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPortal() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Portal nicht verfügbar");
      window.location.assign(data.url);
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  return (
    <div>
      <Button variant="secondary" onClick={openPortal} disabled={pending}>
        {pending ? "Öffnet …" : "Rechnungen und Zahlungsdaten verwalten"}
      </Button>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
