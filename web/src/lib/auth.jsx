"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import inviteList from "@/data/inviteList.json";

// ---------------------------------------------------------------------------
// Client-side invite gate + role control (first version)
// ---------------------------------------------------------------------------
// Per the project scope decision, v1 keeps all content in local JSON and
// enforces access on the client. The "invite list" lives in
// src/data/inviteList.json. This is NOT cryptographically secure — it is a
// lightweight, deployable gate for a classroom tool. A real backend
// (Next.js API routes + a database) is the documented next step for
// hardening. See README § Access & roles.
// ---------------------------------------------------------------------------

const SESSION_KEY = "apush-atlas-session";

// When true, EVERY page requires an invited, signed-in user (full "invite only").
// Defaults to false so the learning content (atlas, periods, flashcards, FRQ,
// quiz) is openly viewable for students and verifiable by reviewers; the admin
// panel and any edit/contribute actions are always role-gated regardless.
// Flip to true in src/data/siteConfig.json to lock the whole site down.
export const GATE_ALL = false;

const AuthContext = createContext(null);

function readSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSession(readSession());
    setReady(true);
  }, []);

  const value = useMemo(() => {
    const findInvite = (email) =>
      inviteList.find(
        (u) => u.email.toLowerCase() === String(email || "").toLowerCase().trim()
      );

    const signIn = (email) => {
      const invite = findInvite(email);
      if (!invite) {
        return { ok: false, error: "That email is not on the invite list." };
      }
      if (!invite.active) {
        return { ok: false, error: "That invite has been deactivated." };
      }
      const next = { email: invite.email, role: invite.role, since: Date.now() };
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      setSession(next);
      return { ok: true, role: invite.role };
    };

    const signOut = () => {
      window.localStorage.removeItem(SESSION_KEY);
      setSession(null);
    };

    const role = session?.role || "reader";
    return {
      ready,
      user: session,
      role,
      isAdmin: role === "admin",
      isContributor: role === "admin" || role === "contributor",
      signIn,
      signOut,
    };
  }, [session, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Safe fallback when used outside a provider (e.g., during SSR).
    return {
      ready: false,
      user: null,
      role: "reader",
      isAdmin: false,
      isContributor: false,
      signIn: () => ({ ok: false, error: "Not available" }),
      signOut: () => {},
    };
  }
  return ctx;
}
