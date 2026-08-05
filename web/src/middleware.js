// src/middleware.js
// Edge-runtime request gate. Verifies the session JWT (jose, no DB) and:
//   - lets public paths (login, auth endpoints, session probe) through;
//   - redirects unsigned-in users to /login (invite-only site);
//   - blocks non-admins from /admin, /stats, and admin API routes.
//
// Admin WRITE routes (POST/PATCH/DELETE on /api/content/*) additionally
// re-check the role in the handler via requireAdmin() — defense in depth,
// since the JWT role could be stale within its TTL.
import { NextResponse } from "next/server";
import { verifySession, SESSION_COOKIE } from "@/lib/auth/jwt";

const ADMIN_PAGES = ["/admin", "/stats"];
// Routes where EVERY method is admin-only.
const ADMIN_API = ["/api/invites"];
const PUBLIC = ["/login", "/signup", "/api/auth", "/api/session"];

const isUnder = (pathname, base) => pathname === base || pathname.startsWith(base + "/");

export async function middleware(req) {
  const { pathname } = req.nextUrl;

  // Static assets and Next internals are never gated.
  if (pathname.startsWith("/_next") || pathname === "/favicon.ico") {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;

  // Public paths: login/signup pages, auth + session endpoints.
  if (PUBLIC.some((p) => isUnder(pathname, p))) {
    // If already signed in and hitting /login or /signup, bounce to home.
    if (session && (pathname === "/login" || pathname === "/signup")) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // Everything else requires a session (invite-only).
  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Admin-only areas. /api/stats (the aggregate GET) is admin-only, but
  // /api/stats/ingest is writable by any signed-in user, so it's excluded.
  const adminArea =
    ADMIN_PAGES.some((p) => isUnder(pathname, p)) ||
    ADMIN_API.some((p) => isUnder(pathname, p)) ||
    pathname === "/api/stats";
  if (adminArea && session.role !== "admin") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Run on everything except Next's own static payloads.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
