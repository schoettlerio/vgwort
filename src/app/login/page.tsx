"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { Footer, SiteHeader } from "@/components/layout/Header";
import { Button, Input, Label } from "@/components/ui";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
  const verified = searchParams.get("verified");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [magicEmail, setMagicEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl,
    });
    setLoading(false);
    if (result?.error) {
      setError("Login fehlgeschlagen. E-Mail bestätigt und Passwort korrekt?");
      return;
    }
    window.location.assign(callbackUrl);
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("resend", {
      email: magicEmail,
      redirect: false,
      callbackUrl,
    });
    setLoading(false);
    if (result?.error) {
      setError("Magic Link konnte nicht gesendet werden.");
      return;
    }
    window.location.assign("/login/verify");
  }

  return (
    <CardShell>
      {verified && (
        <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          E-Mail bestätigt. Du kannst dich jetzt anmelden.
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <form onSubmit={handlePasswordLogin} className="space-y-4">
        <h1 className="text-xl font-semibold">Anmelden</h1>
        <div>
          <Label htmlFor="email">E-Mail</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="password">Passwort</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          Mit Passwort anmelden
        </Button>
        <p className="text-right text-sm">
          <Link
            href="/passwort-vergessen"
            className="text-slate-600 hover:text-teal-800 hover:underline"
          >
            Passwort vergessen?
          </Link>
        </p>
      </form>

      <hr className="my-6 border-slate-200" />

      <form onSubmit={handleMagicLink} className="space-y-4">
        <h2 className="font-medium">Magic Link</h2>
        <div>
          <Label htmlFor="magic-email">E-Mail</Label>
          <Input
            id="magic-email"
            type="email"
            value={magicEmail}
            onChange={(e) => setMagicEmail(e.target.value)}
            required
          />
        </div>
        <Button type="submit" variant="secondary" disabled={loading} className="w-full">
          Login-Link senden
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Noch kein Konto?{" "}
        <Link href="/register" className="text-teal-700 hover:underline">
          Registrieren
        </Link>
      </p>
    </CardShell>
  );
}

function CardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      {children}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
