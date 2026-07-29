"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Route-level error boundary. Next.js hides the real message in production,
 * so we show something useful and log the digest for support requests.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Da ist etwas schiefgelaufen</h1>
      <p className="mt-2 max-w-md text-slate-600">
        Der Fehler liegt bei uns, nicht bei dir. Deine Daten sind unverändert,
        insbesondere wurde nichts an die VG WORT gemeldet.
      </p>

      {error.digest && (
        <p className="mt-4 text-xs text-slate-500">
          Fehlernummer für den Support:{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">
            {error.digest}
          </code>
        </p>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Nochmal versuchen
        </button>
        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Zum Dashboard
        </Link>
      </div>
    </div>
  );
}
