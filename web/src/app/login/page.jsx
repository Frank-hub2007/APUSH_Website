"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import inviteList from "@/data/inviteList.json";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-sm text-ink-400">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { refresh, user } = useAuth();
  const params = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in? Head to the next page (or home).
  // NOTE: full page navigation on purpose. Soft navigation (router.replace)
  // replays the Next.js Router Cache, which — while logged out — was seeded
  // with redirect-to-/login responses for every prefetched nav link. Only a
  // hard navigation clears that cache, otherwise the user lands right back
  // on /login despite a valid session cookie.
  useEffect(() => {
    if (user)
      window.location.assign(params.get("next") || (user.role === "admin" ? "/admin" : "/"));
  }, [user, params]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      // A 2xx means the server verified credentials and set the session
      // cookie — parse the body leniently. On a flaky connection the body
      // can arrive truncated even though the request succeeded; that must
      // not be reported as a failed login.
      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) {
        setError(data.error || `Sign-in failed (${res.status}). Try again.`);
        return;
      }
      try {
        window.localStorage.setItem("apush_account_created", "1");
      } catch {
        /* ignore */
      }
      await refresh();
      // Full page load (not router.replace): the Router Cache holds
      // redirect-to-login entries from pre-login prefetches; a hard nav
      // bypasses and discards them (see the effect above).
      const next = params.get("next");
      const role = data.user?.role || user?.role;
      window.location.assign(next || (role === "admin" ? "/admin" : "/"));
    } catch {
      setError(
        "Network error — the request didn't complete. Check your connection (or retry); vercel.app can be intermittent on some networks."
      );
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (value) => {
    setIdentifier(value);
    setError("");
  };

  // Build a quick-fill list of seeded identifiers (username or email).
  const seeded = inviteList
    .map((u) => u.username || u.email)
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-xl border border-ink-200 bg-surface p-6 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Sign in</h1>
        <p className="mt-1 text-sm text-ink-500">
          Welcome back. Sign in with your username (or email) and password.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">
              Username or email
            </span>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              placeholder="username or you@school.edu"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Your password"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          {error && (
            <p className="rounded-md bg-garnet/10 px-3 py-2 text-xs text-garnet">{error}</p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-navy px-4 py-2 text-sm font-semibold text-parchment hover:bg-ink-800 disabled:opacity-50"
          >
            {busy ? "Please wait…" : "Sign in"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-ink-500">
          Don&apos;t have an account?{" "}
          <Link
            href={params.get("next") ? `/signup?next=${encodeURIComponent(params.get("next"))}` : "/signup"}
            className="font-semibold text-navy hover:underline"
          >
            Sign up
          </Link>
        </p>

        {seeded.length > 0 && (
          <div className="mt-5 rounded-md border border-dashed border-ink-200 bg-ink-50 p-3">
            <p className="text-xs font-semibold text-ink-700">Seeded accounts (dev)</p>
            <p className="mb-2 text-[11px] text-ink-500">
              Click to autofill an identifier. Set the admin password via{" "}
              <code className="rounded bg-surface px-1">BOOTSTRAP_ADMIN_PASSWORD</code>.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {seeded.map((idv) => (
                <button
                  key={idv}
                  onClick={() => quickFill(idv)}
                  className="rounded-md border border-ink-200 bg-surface px-2 py-1 text-[11px] text-ink-700 hover:border-ink-400"
                >
                  {idv}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
