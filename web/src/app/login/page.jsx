"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import inviteList from "@/data/inviteList.json";

export default function LoginPage() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const res = signIn(email);
    if (res.ok) {
      setError("");
      router.push(res.role === "admin" ? "/admin" : "/");
    } else {
      setError(res.error);
    }
  };

  const quickFill = (e) => {
    setEmail(e);
    setError("");
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Sign in</h1>
        <p className="mt-1 text-sm text-ink-500">
          This site is invite-only. Enter your invited email to continue. (In this
          first version, sign-in is validated against the local invite list and
          stored in your browser.)
        </p>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">
              Email
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@school.edu"
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
          </label>
          {error && (
            <p className="rounded-md bg-garnet/10 px-3 py-2 text-xs text-garnet">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-md bg-navy px-4 py-2 text-sm font-semibold text-parchment hover:bg-ink-800"
          >
            Sign in
          </button>
        </form>

        <div className="mt-5 rounded-md border border-dashed border-ink-200 bg-ink-50 p-3">
          <p className="text-xs font-semibold text-ink-700">Demo invites</p>
          <p className="mb-2 text-[11px] text-ink-500">
            Click to autofill (for review and local testing):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {inviteList.map((u) => (
              <button
                key={u.email}
                onClick={() => quickFill(u.email)}
                className="rounded-md border border-ink-200 bg-white px-2 py-1 text-[11px] text-ink-700 hover:border-ink-400"
              >
                {u.email} · <span className="font-semibold">{u.role}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
