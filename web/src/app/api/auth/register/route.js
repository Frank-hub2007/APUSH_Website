// POST /api/auth/register — an invited user (pending, no password) sets a
// password and activates their account; they're signed in immediately.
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
  password = String(password || "");

  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const invite = await repo.userByEmail(email);
  if (!invite) {
    return NextResponse.json(
      { error: "That email is not on the invite list. Ask an admin to invite you." },
      { status: 403 }
    );
  }
  if (invite.status === "disabled") {
    return NextResponse.json({ error: "This invite has been deactivated." }, { status: 403 });
  }
  if (invite.password_hash) {
    return NextResponse.json(
      { error: "This email is already registered. Sign in instead." },
      { status: 409 }
    );
  }

  const hash = bcrypt.hashSync(password, 10);
  await repo.setUserPassword(invite.id, hash); // sets status = 'active'
  const user = await repo.userById(invite.id);

  const token = await signSession({ id: user.id, email: user.email, role: user.role });
  cookies().set(SESSION_COOKIE, token, cookieOptions);
  return NextResponse.json({ ok: true, user: { email: user.email, role: user.role } });
}
