// src/lib/auth/jwt.js
// Edge-compatible session JWT helpers (jose). Imported by BOTH the middleware
// (Edge runtime) and Node-side route handlers — so it must NOT import the
// database or any Node-only module. The role is embedded in the token so
// middleware can gate admin routes without a DB lookup.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "apush_sess";
const ALG = "HS256";
const TTL_SECONDS = 60 * 60 * 8; // 8 hours

function secret() {
  const raw = process.env.AUTH_SECRET;
  if (!raw || raw.startsWith("please-change-me")) {
    // dev-only fallback so the app runs before .env.local is configured.
    // Production MUST set AUTH_SECRET (see .env.example).
    return new TextEncoder().encode("dev-insecure-secret-do-not-use-in-prod");
  }
  return new TextEncoder().encode(raw);
}

export async function signSession({ id, email, username, role }) {
  return new SignJWT({ email: email ?? null, username: username ?? null, role })
    .setProtectedHeader({ alg: ALG })
    .setSubject(String(id))
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(secret());
}

// Returns the decoded payload, or null if missing/invalid/expired.
export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: [ALG] });
    return payload;
  } catch {
    return null;
  }
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: TTL_SECONDS,
};
