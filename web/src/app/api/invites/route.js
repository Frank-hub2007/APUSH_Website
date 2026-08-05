// GET  /api/invites   — list users/invites (admin)
// POST /api/invites   — invite a new user {email, role} (admin)
import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ items: await repo.allUsers() });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 403 });
  }
}

export async function POST(req) {
  try {
    const admin = await requireAdmin();
    const { email, role } = await req.json();
    const cleanEmail = String(email || "").toLowerCase().trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail))
      return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
    if (!["admin", "guest"].includes(role))
      return NextResponse.json({ error: "Role must be admin or guest." }, { status: 400 });
    if (await repo.userByEmail(cleanEmail))
      return NextResponse.json({ error: "That email is already on the list." }, { status: 409 });

    const user = await repo.createUser({ email: cleanEmail, role, status: "pending" });
    return NextResponse.json({ ok: true, item: user });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 400 });
  }
}
