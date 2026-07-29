import Link from "next/link";

import { Footer, SiteHeader } from "@/components/layout/Header";

export const metadata = { title: "Seite nicht gefunden — Zaehlmarke.de" };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16 text-center">
        <p className="text-5xl font-bold text-teal-800">404</p>
        <h1 className="mt-4 text-2xl font-bold">Diese Seite gibt es nicht</h1>
        <p className="mt-2 text-slate-600">
          Vielleicht wurde sie verschoben, oder in der Adresse steckt ein
          Tippfehler.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Zur Startseite
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Zum Dashboard
          </Link>
          <Link
            href="/docs"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Zur Dokumentation
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
