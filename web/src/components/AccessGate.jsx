"use client";

import { useAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";

/**
 * Lightweight client-side role guard for progressive enhancement. The real,
 * hard-and-fast gate is src/middleware.js (which blocks unsigned-in users and
 * non-admins at the server before the page renders). This component just:
 *   - waits for the client session to load (avoids a flash of gated content);
 *   - renders a friendly "no access" panel if a role mismatch slips through.
 *
 * mode="admin"    — only admins (used by /admin, /stats)
 * mode="optional" — any signed-in user (default; the learning pages)
 */
export default function AccessGate({ children, mode = "optional", title, blurb }) {
  const { ready, user, role } = useAuth();

  if (!ready) {
    return (
      <div className="grid h-40 place-items-center text-sm text-ink-400">
        Checking access…
      </div>
    );
  }

  if (!user) {
    // Middleware should have redirected already; this is a graceful fallback.
    return (
      <div className="mx-auto max-w-md rounded-xl border border-ink-200 bg-surface p-8 text-center shadow-sm">
        <h2 className="font-serif text-2xl font-bold text-ink-900">Sign in required</h2>
        <p className="mt-2 text-sm text-ink-600">
          Please sign in to continue. First time? You can create a free visitor account.
        </p>
        <a
          href="/login"
          className="mt-4 inline-block rounded-md bg-navy px-4 py-2 text-sm font-semibold text-parchment hover:bg-ink-800"
        >
          Go to sign in
        </a>
      </div>
    );
  }

  if (mode === "admin" && !can(role, "canAccessAdmin")) {
    return <Deny title="Admin access required" blurb="Only admins can open this page." />;
  }

  return children;
}

function Deny({ title, blurb }) {
  const { signOut } = useAuth();
  return (
    <div className="mx-auto max-w-md rounded-xl border border-garnet/30 bg-garnet/5 p-8 text-center">
      <h2 className="font-serif text-2xl font-bold text-garnet">{title}</h2>
      <p className="mt-2 text-sm text-ink-600">{blurb}</p>
      <p className="mt-1 text-xs text-ink-400">Your role does not permit this action.</p>
      <button
        onClick={signOut}
        className="mt-4 rounded-md border border-ink-300 px-3 py-1.5 text-xs hover:bg-ink-100"
      >
        Sign out
      </button>
    </div>
  );
}
