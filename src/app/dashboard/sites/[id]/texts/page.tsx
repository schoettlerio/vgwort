"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { DashboardHeader, Footer } from "@/components/layout/Header";
import { Card, StatusBadge } from "@/components/ui";

interface TextRow {
  id: string;
  title: string;
  canonicalUrl: string;
  charCount: number;
  reportStatus: string;
}

export default function TextsListPage() {
  const params = useParams<{ id: string }>();
  const siteId = params.id;
  const [texts, setTexts] = useState<TextRow[]>([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch(`/api/sites/${siteId}/texts?status=${filter}`)
      .then((r) => r.json())
      .then((d) => setTexts(d.texts ?? []));
  }, [siteId, filter]);

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Texte</h1>
          <Link
            href={`/dashboard/sites/${siteId}/texts/new`}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm text-white"
          >
            Neuer Text
          </Link>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {["all", "counting", "reportable", "reported", "too_short", "rejected"].map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`rounded-full px-3 py-1 text-xs ${
                  filter === status
                    ? "bg-teal-700 text-white"
                    : "bg-white border border-slate-300"
                }`}
              >
                {status}
              </button>
            ),
          )}
        </div>

        <Card>
          {texts.length === 0 ? (
            <p className="text-sm text-slate-600">Keine Texte gefunden.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {texts.map((text) => (
                <li key={text.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{text.title}</p>
                    <p className="text-sm text-slate-500">{text.canonicalUrl}</p>
                    <p className="text-xs text-slate-400">{text.charCount} Zeichen</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={text.reportStatus} />
                    <Link
                      href={`/dashboard/sites/${siteId}/texts/${text.id}`}
                      className="text-sm text-teal-700 hover:underline"
                    >
                      Details
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </main>
      <Footer />
    </div>
  );
}
