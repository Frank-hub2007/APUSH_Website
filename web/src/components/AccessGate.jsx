"use client";

import Link from "next/link";
import { useAuth, GATE_ALL } from "@/lib/auth";

/**
 * Wraps page content with role-based access control.
 * - mode="admin":   requires role === "admin"
 * - mode="contrib": requires admin OR contributor
 * - mode="optional": shown to everyone (unless GATE_ALL and not signed in)
 *
 * The learning pages (atlas, periods, flashcards, frq, quiz) use the default
 * "optional" so students and reviewers can read them. The admin panel uses
 * "admin". Set GATE_ALL=true to force sign-in everywhere.
 */
export default function AccessGate({ children, mode = "optional", title, blurb }) {
  const { ready, user, role, isAdmin, isContributor } = useAuth();

  // Don't render gated children until we know the auth state — otherwise SSR
  // (where the session is always null) would render protected content or crash
  // on user-derived values before hydration.
  if (!ready) {
    return (
      <div className="grid h-40 place-items-center text-sm text-ink-400">
        Checking access…
      </div>
    );
  }

  if (GATE_ALL && !user) {
    return <SignInWall />;
  }

  if (mode === "admin" && !isAdmin) {
    return <Deny title="Admin access required" blurb="Only admins can open the admin panel." />;
  }
  if (mode === "contrib" && !isContributor) {
    return <Deny title="Contributor access required" blurb="You need an admin or contributor invite to edit content." />;
  }

  return children;
}

function SignInWall() {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-ink-200 bg-white p-8 text-center shadow-sm">
      <h2 className="font-serif text-2xl font-bold text-ink-900">Sign in required</h2>
      <p className="mt-2 text-sm text-ink-600">
        This site is invite-only. Sign in with your invited email to continue.
      </p>
      <Link
        href="/login"
        className="mt-4 inline-block rounded-md bg-navy px-4 py-2 text-sm font-semibold text-parchment hover:bg-ink-800"
      >
        Go to sign in
      </Link>
    </div>
  );
}

function Deny({ title, blurb }) {
  const { signOut } = useAuth();
  return (
    <div className="mx-auto max-w-md rounded-xl border border-garnet/30 bg-garnet/5 p-8 text-center">
      <h2 className="font-serif text-2xl font-bold text-garnet">{title}</h2>
      <p className="mt-2 text-sm text-ink-600">{blurb}</p>
      <p className="mt-1 text-xs text-ink-400">
        Your role does not permit this action.
      </p>
      <button
        onClick={signOut}
        className="mt-4 rounded-md border border-ink-300 px-3 py-1.5 text-xs hover:bg-ink-100"
      >
        Sign out
      </button>
    </div>
  );
}
