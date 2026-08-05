// POST /api/auth/login — verify username-or-email + password, issue a session cookie.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { repo } from "@/lib/db";
import { signSession, cookieOptions, SESSION_COOKIE } from "@/lib/auth/jwt";

export async function POST(req) {
  let identifier, email, password;
  try {
    ({ identifier, email, password } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  // Accept either { identifier } or the legacy { email } field.
  const lookup = String(identifier ?? email ?? "").trim();

  let user;
  try {
    user = await repo.userByIdentifier(lookup);
  } catch (e) {
    // DB unreachable (e.g. DATABASE_URL not set on the host, or connection
    // refused). Surface a specific message + log the real error for Vercel.
    console.error("[auth/login] DB error:", e);
    const notConfigured = /DATABASE_URL/i.test(e?.message || "");
    return NextResponse.json(
      {
        error: notConfigured
          ? "Database is not configured on the server (DATABASE_URL is not set)."
          : "Could not connect to the database from the server.",
      },
      { status: 503 }
    );
  }
  if (!user || !user.password_hash) {
    return NextResponse.json(
      { error: "No account matches. Sign up first, or check your username/email." },
      { status: 401 }
    );
  }
  if (user.status === "disabled") {
    return NextResponse.json({ error: "This account has been deactivated." }, { status: 403 });
  }
  const ok = bcrypt.compareSync(String(password || ""), user.password_hash);
  if (!ok) {
    return NextResponse.json({ error: "Incorrect username/email or password." }, { status: 401 });
  }

  const token = await signSession({
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
  });
  cookies().set(SESSION_COOKIE, token, cookieOptions);
  return NextResponse.json({
    ok: true,
    user: { email: user.email, username: user.username, role: user.role },
  });
}
