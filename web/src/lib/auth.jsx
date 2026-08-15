"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// ---------------------------------------------------------------------------
// Client session hook (server-backed).
// The real access gate is src/middleware.js + the route handlers. This context
// simply mirrors the server session so components can render role-aware UI
// (e.g., show the admin link, sign out). Sign-in / registration happen via the
// /api/auth/* routes from the login page.
// ---------------------------------------------------------------------------

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/session", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    // middleware will bounce to /login on the next protected navigation,
    // but send the browser there explicitly (full load — also drops any
    // stale Router Cache entries from the authenticated session).
    if (typeof window !== "undefined") window.location.assign("/login");
  }, []);

  const value = useMemo(() => {
    const role = user?.role || "guest";
    return {
      ready,
      user,
      role,
      isAdmin: role === "admin",
      isGuest: role === "guest",
      refresh,
      signOut,
    };
  }, [user, ready, refresh, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Safe fallback when used outside a provider (e.g., during SSR).
    return {
      ready: false,
      user: null,
      role: "guest",
      isAdmin: false,
      isGuest: true,
      refresh: async () => {},
      signOut: async () => {},
    };
  }
  return ctx;
}
