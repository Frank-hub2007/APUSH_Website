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

  const user = await repo.userByIdentifier(lookup);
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
