"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="text-sm text-ink-400">Loading…</div>}>
      <SignupForm />
    </Suspense>
  );
}

function SignupForm() {
  const { refresh, user } = useAuth();
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in? Go to the atlas. Full page navigation on purpose —
  // soft nav would replay Router Cache redirect-to-/login entries seeded by
  // pre-login link prefetches (see login/page.jsx for details).
  useEffect(() => {
    if (user) window.location.assign(params.get("next") || "/");
  }, [user, params]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, email: email || undefined, displayName: displayName || undefined }),
      });
      // Lenient parse: a 2xx means the account was created and the session
      // cookie is set — a truncated body on a flaky network is still success.
      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) {
        setError(data.error || `Could not create your account (${res.status}).`);
        return;
      }
      try {
        window.localStorage.setItem("apush_account_created", "1");
      } catch {
        /* ignore */
      }
      await refresh();
      // Full page load to discard the Router Cache (see comment above).
      window.location.assign(params.get("next") || "/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-xl border border-ink-200 bg-surface p-6 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Create your account</h1>
        <p className="mt-1 text-sm text-ink-500">
          Sign up to explore the atlas. New accounts are read-only{" "}
          <span className="font-semibold">visitor</span> accounts — you can view and interact with
          everything but cannot edit content or open admin tools.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">Username</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              maxLength={32}
              pattern="[A-Za-z0-9_.\-]+"
              placeholder="choose a username"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">
              Display name <span className="font-normal normal-case text-ink-400">(optional)</span>
            </span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={40}
              placeholder="How your name should appear"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">
              Password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="At least 8 characters"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">
              Confirm password
            </span>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              placeholder="Re-enter your password"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">
              Email <span className="font-normal normal-case text-ink-400">(optional)</span>
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@school.edu"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          {error && <p className="rounded-md bg-garnet/10 px-3 py-2 text-xs text-garnet">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-navy px-4 py-2 text-sm font-semibold text-parchment hover:bg-ink-800 disabled:opacity-50"
          >
            {busy ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-ink-500">
          Already have an account?{" "}
          <Link
            href={params.get("next") ? `/login?next=${encodeURIComponent(params.get("next"))}` : "/login"}
            className="font-semibold text-navy hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
