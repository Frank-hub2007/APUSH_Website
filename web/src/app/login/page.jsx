"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in? Head to the next page (or home).
  useEffect(() => {
    if (user) router.replace(params.get("next") || (user.role === "admin" ? "/admin" : "/"));
  }, [user, router, params]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Try again.");
        return;
      }
      await refresh();
      const next = params.get("next");
      router.replace(next || (data.user?.role === "admin" ? "/admin" : "/"));
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (e) => {
    setEmail(e);
    setError("");
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-xl border border-ink-200 bg-surface p-6 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">
          {mode === "login" ? "Sign in" : "Claim your invite"}
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          {mode === "login"
            ? "Welcome back. Sign in with the password you set when you claimed your invite."
            : "Enter your invited email and choose a password to activate your account."}
        </p>

        {/* Mode toggle */}
        <div className="mt-4 inline-flex rounded-md border border-ink-200 p-0.5 text-xs">
          {[
            ["login", "Sign in"],
            ["register", "Claim invite"],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setMode(k);
                setError("");
              }}
              className={`rounded px-3 py-1.5 font-medium transition-colors ${
                mode === k ? "bg-navy text-parchment" : "text-ink-600 hover:text-ink-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@school.edu"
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
              minLength={mode === "register" ? 8 : undefined}
              placeholder={mode === "register" ? "At least 8 characters" : "Your password"}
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
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Activate account"}
          </button>
        </form>

        <div className="mt-5 rounded-md border border-dashed border-ink-200 bg-ink-50 p-3">
          <p className="text-xs font-semibold text-ink-700">Seeded accounts (dev)</p>
          <p className="mb-2 text-[11px] text-ink-500">
            Click to autofill an email. Set passwords via <code className="rounded bg-surface px-1">BOOTSTRAP_ADMIN_PASSWORD</code> or the claim-invite flow.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {inviteList.map((u) => (
              <button
                key={u.email}
                onClick={() => quickFill(u.email)}
                className="rounded-md border border-ink-200 bg-surface px-2 py-1 text-[11px] text-ink-700 hover:border-ink-400"
              >
                {u.email}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
