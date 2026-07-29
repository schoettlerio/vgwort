import Link from "next/link";

import { NON_AFFILIATION_SHORT } from "@/lib/legal";

export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-lg font-bold text-teal-800">
          Zaehlmarke.de
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/#funktionen" className="text-slate-600 hover:text-teal-800">
            Funktionen
          </Link>
          <Link href="/preise" className="text-slate-600 hover:text-teal-800">
            Preise
          </Link>
          <Link href="/docs" className="text-slate-600 hover:text-teal-800">
            Docs
          </Link>
          <Link href="/login" className="text-slate-600 hover:text-teal-800">
            Login
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
          >
            Kostenlos testen
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function DashboardHeader({ email }: { email?: string | null }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/dashboard" className="text-lg font-bold text-teal-800">
          Zaehlmarke.de
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          <Link href="/dashboard" className="text-slate-600 hover:text-teal-800">
            Übersicht
          </Link>
          <Link
            href="/dashboard/billing"
            className="text-slate-600 hover:text-teal-800"
          >
            Tarif
          </Link>
          <Link
            href="/dashboard/account"
            className="text-slate-600 hover:text-teal-800"
          >
            Konto
          </Link>
          <Link href="/docs" className="text-slate-600 hover:text-teal-800">
            Docs
          </Link>
          <span className="hidden text-slate-500 sm:inline">{email}</span>
          <Link
            href="/api/auth/signout"
            className="text-slate-600 hover:text-teal-800"
          >
            Abmelden
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="mb-4 text-xs leading-relaxed text-slate-500">
          {NON_AFFILIATION_SHORT}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-600">
          <p>© {new Date().getFullYear()} Zaehlmarke.de</p>
          <div className="flex gap-4">
            <Link href="/preise" className="hover:text-teal-800">
              Preise
            </Link>
            <Link href="/agb" className="hover:text-teal-800">
              AGB
            </Link>
            <Link href="/widerruf" className="hover:text-teal-800">
              Widerruf
            </Link>
            {/* Required by § 312k BGB: permanently visible cancellation link. */}
            <Link href="/kuendigen" className="hover:text-teal-800">
              Verträge kündigen
            </Link>
            <Link href="/datenschutz" className="hover:text-teal-800">
              Datenschutz
            </Link>
            <Link href="/avv" className="hover:text-teal-800">
              AVV
            </Link>
            <Link href="/impressum" className="hover:text-teal-800">
              Impressum
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
