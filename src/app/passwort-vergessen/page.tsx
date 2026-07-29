"use client";

import Link from "next/link";
import { useState } from "react";

import { Footer, SiteHeader } from "@/components/layout/Header";
import { Button, Input, Label } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setLoading(false);
    setMessage(
      data.message ??
        "Falls ein Konto mit dieser Adresse existiert, ist eine E-Mail unterwegs.",
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="mb-2 text-xl font-semibold">Passwort vergessen</h1>
          <p className="mb-6 text-sm text-slate-600">
            Trage deine E-Mail-Adresse ein. Wir schicken dir einen Link, mit dem
            du ein neues Passwort setzen kannst.
          </p>

          {message ? (
            <div>
              <p className="rounded-lg bg-green-50 p-3 text-sm text-green-900">
                {message}
              </p>
              <p className="mt-6 text-center text-sm">
                <Link href="/login" className="text-teal-700 hover:underline">
                  Zurück zur Anmeldung
                </Link>
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">E-Mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Wird gesendet …" : "Link anfordern"}
              </Button>
              <p className="text-center text-sm text-slate-600">
                <Link href="/login" className="text-teal-700 hover:underline">
                  Zurück zur Anmeldung
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
