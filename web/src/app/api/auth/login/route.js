// POST /api/auth/login — verify email + password, issue a session cookie.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { repo } from "@/lib/db";
import { signSession, cookieOptions, SESSION_COOKIE } from "@/lib/auth/jwt";

export async function POST(req) {
  let email, password;
  try {
    ({ email, password } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  email = String(email || "").toLowerCase().trim();

  const user = repo.userByEmail(email);
  if (!user || !user.password_hash) {
    return NextResponse.json(
      { error: "That email is not registered. Ask an admin to invite you, then claim your invite." },
      { status: 401 }
    );
  }
  if (user.status === "disabled") {
    return NextResponse.json({ error: "This account has been deactivated." }, { status: 403 });
  }
  const ok = bcrypt.compareSync(String(password || ""), user.password_hash);
  if (!ok) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  const token = await signSession({ id: user.id, email: user.email, role: user.role });
  cookies().set(SESSION_COOKIE, token, cookieOptions);
  return NextResponse.json({ ok: true, user: { email: user.email, role: user.role } });
}
