"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { DashboardHeader, Footer } from "@/components/layout/Header";
import { Button, Card, Input, Label, Textarea } from "@/components/ui";
import { computeCharCount } from "@/lib/vgwort/text";

export default function NewTextPage() {
  const params = useParams<{ id: string }>();
  const siteId = params.id;
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    canonicalUrl: "",
    content: "",
    isHtml: false,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch(`/api/sites/${siteId}/texts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Fehler beim Speichern");
      return;
    }
    router.push(`/dashboard/sites/${siteId}/texts/${data.text.id}`);
  }

  const charEstimate = computeCharCount(form.content, form.isHtml);

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Text registrieren</h1>
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
        )}
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Titel</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                maxLength={100}
              />
            </div>
            <div>
              <Label>Canonical URL</Label>
              <Input
                value={form.canonicalUrl}
                onChange={(e) =>
                  setForm({ ...form, canonicalUrl: e.target.value })
                }
                required
              />
            </div>
            <div>
              <Label>Inhalt</Label>
              <Textarea
                rows={12}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                required
              />
              <p className="mt-1 text-xs text-slate-500">
                Klartext-Zeichen (geschätzt): {charEstimate} / min. 1800
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isHtml}
                onChange={(e) => setForm({ ...form, isHtml: e.target.checked })}
              />
              HTML-Inhalt
            </label>
            <div className="flex gap-2">
              <Link
                href={`/dashboard/sites/${siteId}/texts`}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Abbrechen
              </Link>
              <Button type="submit" disabled={loading}>
                Speichern & Marke zuweisen
              </Button>
            </div>
          </form>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
