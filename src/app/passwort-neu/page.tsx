"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { Footer, SiteHeader } from "@/components/layout/Header";
import { Button, Input, Label } from "@/components/ui";

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== repeat) {
      setError("Die beiden Passwörter stimmen nicht überein.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Das hat nicht geklappt.");
      return;
    }
    setDone(true);
  }

  if (!token) {
    return (
      <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
        Dieser Link ist unvollständig. Fordere unter{" "}
        <Link href="/passwort-vergessen" className="underline">
          Passwort vergessen
        </Link>{" "}
        einen neuen an.
      </p>
    );
  }

  if (done) {
    return (
      <div>
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-900">
          Passwort geändert. Du kannst dich jetzt anmelden.
        </p>
        <p className="mt-6 text-center text-sm">
          <Link href="/login" className="text-teal-700 hover:underline">
            Zur Anmeldung
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}
      <div>
        <Label htmlFor="password">Neues Passwort</Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
        <p className="mt-1 text-xs text-slate-500">Mindestens 8 Zeichen.</p>
      </div>
      <div>
        <Label htmlFor="repeat">Passwort wiederholen</Label>
        <Input
          id="repeat"
          type="password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Wird gespeichert …" : "Passwort speichern"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="mb-6 text-xl font-semibold">Neues Passwort setzen</h1>
          <Suspense>
            <ResetForm />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
