"use client";

import { useState } from "react";

import { Button, Input, Label } from "@/components/ui";

function Feedback({ state }: { state: { ok: boolean; text: string } | null }) {
  if (!state) return null;
  return (
    <p
      className={
        state.ok
          ? "mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-900"
          : "mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"
      }
    >
      {state.text}
    </p>
  );
}

export function ProfileForm({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName);
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setState(null);

    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    setLoading(false);
    setState(
      res.ok
        ? { ok: true, text: "Gespeichert." }
        : { ok: false, text: data.error ?? "Speichern fehlgeschlagen." },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={100}
        />
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "Speichert …" : "Speichern"}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setState(null);

    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    setLoading(false);

    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setState({ ok: true, text: "Passwort geändert." });
    } else {
      setState({ ok: false, text: data.error ?? "Änderung fehlgeschlagen." });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="current">Aktuelles Passwort</Label>
        <Input
          id="current"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
      </div>
      <div>
        <Label htmlFor="new">Neues Passwort</Label>
        <Input
          id="new"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
        <p className="mt-1 text-xs text-slate-500">Mindestens 8 Zeichen.</p>
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "Ändert …" : "Passwort ändern"}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

export function DeleteAccountForm() {
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm }),
    });

    if (res.ok) {
      // The session cookie now points at a deleted user; sign out cleanly.
      window.location.assign("/api/auth/signout");
      return;
    }

    const data = await res.json();
    setLoading(false);
    setError(data.error ?? "Löschung fehlgeschlagen.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="confirm">
          Tippe <span className="font-mono font-semibold">LÖSCHEN</span>, um zu
          bestätigen
        </Label>
        <Input
          id="confirm"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          autoComplete="off"
        />
      </div>
      <Button
        type="submit"
        disabled={loading || confirm !== "LÖSCHEN"}
        className="bg-red-700 hover:bg-red-800"
      >
        {loading ? "Wird gelöscht …" : "Konto endgültig löschen"}
      </Button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
