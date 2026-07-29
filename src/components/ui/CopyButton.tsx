"use client";

export function CopyButton({ value }: { value: string }) {
  return (
    <button
      type="button"
      className="rounded border border-slate-300 px-3 py-1 text-xs hover:bg-slate-50"
      onClick={() => navigator.clipboard.writeText(value)}
    >
      Kopieren
    </button>
  );
}
