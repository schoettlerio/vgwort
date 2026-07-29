import Link from "next/link";

import { Footer, SiteHeader } from "@/components/layout/Header";

export default function VerifyLoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="mb-2 text-xl font-semibold">E-Mail prüfen</h1>
          <p className="text-sm text-slate-600">
            Wir haben dir einen Login-Link gesendet. Er ist 15 Minuten gültig.
          </p>
          <Link href="/login" className="mt-4 inline-block text-teal-700 hover:underline">
            Zurück zum Login
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
