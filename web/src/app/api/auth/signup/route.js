// POST /api/auth/signup — public self-registration.
// Anyone may create a read-only "visitor" account with username + password.
// This is intentionally open (no invite required) to match the demo auth flow;
// the role is fixed to visitor so self-registered users can never gain admin
// privileges. (Admin accounts are seeded or created via scripts/create_admin.mjs.)
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { repo } from "@/lib/db";
import { signSession, cookieOptions, SESSION_COOKIE } from "@/lib/auth/jwt";

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;

export async function POST(req) {
  let username, password, email, displayName;
  try {
    ({ username, password, email, displayName } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  username = String(username || "").trim();
  password = String(password || "");
  email = email ? String(email).trim().toLowerCase() : null;
  displayName = String(displayName || "").trim().slice(0, 40) || null;

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3–32 characters: letters, numbers, dot, underscore, dash." },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "If you provide an email, it must be valid." }, { status: 400 });
  }

  if (await repo.userByUsername(username)) {
    return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
  }
  if (email && (await repo.userByEmail(email))) {
    return NextResponse.json({ error: "That email is already registered." }, { status: 409 });
  }

  const hash = bcrypt.hashSync(password, 10);
  const user = await repo.createUser({
    email,
    username,
    displayName,
    role: "visitor",
    status: "active",
    passwordHash: hash,
  });

  const token = await signSession({
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
  });
  cookies().set(SESSION_COOKIE, token, cookieOptions);
  return NextResponse.json({
    ok: true,
    user: {
      email: user.email,
      username: user.username,
      displayName: user.display_name ?? null,
      role: user.role,
    },
  });
}
