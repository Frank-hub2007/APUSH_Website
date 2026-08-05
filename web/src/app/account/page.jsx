"use client";

import { useEffect, useState } from "react";
import AccessGate from "@/components/AccessGate";
import { useAuth } from "@/lib/auth";
import { roleLabel } from "@/lib/permissions";

export default function AccountPage() {
  return (
    <AccessGate mode="optional">
      <AccountContent />
    </AccessGate>
  );
}

function AccountContent() {
  const { user, refresh } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState("");

  // Prefill the field once the session loads.
  useEffect(() => {
    if (user) setDisplayName(user.displayName || "");
  }, [user]);

  if (!user) return null;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: displayName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save.");
        return;
      }
      await refresh();
      setSavedAt(new Date().toLocaleTimeString());
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <header className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Your account</h1>
        <p className="text-sm text-ink-500">
          Manage your profile. Your display name is shown across the site and you can change it any
          time — no need to ask an admin.
        </p>
      </header>

      <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">Profile</h2>
        <form onSubmit={save} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">
              Display name
            </span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={40}
              placeholder="How your name should appear (e.g. Jane D.)"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
            <span className="mt-1 block text-[11px] text-ink-400">
              Optional. Leave blank to show your username instead. Up to 40 characters.
            </span>
          </label>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-parchment hover:bg-ink-800 disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save display name"}
            </button>
            {savedAt && !error && (
              <span className="text-xs text-emerald-700">Saved ✓ (at {savedAt})</span>
            )}
            {error && <span className="text-xs text-garnet">{error}</span>}
          </div>
        </form>

        <dl className="mt-6 space-y-2 border-t border-ink-100 pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Username</dt>
            <dd className="font-medium text-ink-800">{user.username || "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Email</dt>
            <dd className="font-medium text-ink-800">{user.email || "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-500">Role</dt>
            <dd>
              <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold text-ink-700">
                {roleLabel(user.role)}
              </span>
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-[11px] text-ink-400">
          Username, email, and role can&apos;t be changed here. Ask an admin if you need those
          updated.
        </p>
      </section>
    </div>
  );
}
