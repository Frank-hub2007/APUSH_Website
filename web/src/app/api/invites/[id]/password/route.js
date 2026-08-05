// POST /api/invites/[id]/password — admin sets/changes a user's password.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { repo } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";

export async function POST(req, { params }) {
  try {
    await requireAdmin();
    const id = Number(params.id);
    const { password } = await req.json();
    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }
    const target = await repo.userById(id);
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
    await repo.setUserPassword(id, bcrypt.hashSync(password, 10)); // also flips status -> active
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 403 });
  }
}
