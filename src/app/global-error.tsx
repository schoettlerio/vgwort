"use client";

import { useEffect } from "react";

/**
 * Catches failures in the root layout itself. Because that layout is what
 * broke, this component has to render its own <html> and <body> and cannot
 * rely on any shared styling.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="de">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          background: "#f8fafc",
          color: "#0f172a",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: "28rem" }}>
          <p
            style={{
              fontWeight: 700,
              color: "#115e59",
              marginBottom: "1.5rem",
            }}
          >
            Zaehlmarke.de
          </p>
          <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.5rem" }}>
            Die Anwendung konnte nicht geladen werden
          </h1>
          <p style={{ color: "#475569", lineHeight: 1.6 }}>
            Bitte lade die Seite neu. Bleibt der Fehler bestehen, melde dich
            bei uns.
          </p>
          {error.digest && (
            <p
              style={{
                fontSize: "0.75rem",
                color: "#64748b",
                marginTop: "1rem",
              }}
            >
              Fehlernummer: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "2rem",
              background: "#0f766e",
              color: "#ffffff",
              border: "none",
              borderRadius: "0.5rem",
              padding: "0.75rem 1.5rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Neu laden
          </button>
        </div>
      </body>
    </html>
  );
}
