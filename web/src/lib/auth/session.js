// src/lib/auth/session.js
// Node-runtime helpers for route handlers: read the current user from the
// request cookie, and role-gate admin writes (defense in depth on top of the
// middleware, which only trusts the JWT's embedded role).
import { cookies } from "next/headers";
import { verifySession, SESSION_COOKIE } from "./jwt";
import { repo } from "@/lib/db";

// Returns {id, email, username, displayName, role} or null. Verifies the JWT,
// then re-reads the role from the DB so a demoted admin loses privileges before
// their token expires.
export async function getCurrentUser() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const payload = await verifySession(token);
  if (!payload) return null;
  const row = await repo.userById(payload.sub);
  if (!row || row.status === "disabled") return null;
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    displayName: row.display_name ?? null,
    role: row.role,
  };
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    const err = new Error("unauthorized");
    err.status = 401;
    throw err;
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") {
    const err = new Error("forbidden");
    err.status = 403;
    throw err;
  }
  return user;
}
