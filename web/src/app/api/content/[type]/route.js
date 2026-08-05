// GET  /api/content/[type]      — list (any signed-in user)
// POST /api/content/[type]      — create (admin)
import { NextResponse } from "next/server";
import { CONTENT } from "@/lib/content/registry";
import { getCurrentUser, requireAdmin } from "@/lib/auth/session";

export async function GET(req, { params }) {
  const type = CONTENT[params.type];
  if (!type) return NextResponse.json({ error: "Unknown content type." }, { status: 404 });
  // Content is readable by any signed-in user (middleware guarantees a session).
  await getCurrentUser();
  const items = await type.list();
  return NextResponse.json({ items });
}

export async function POST(req, { params }) {
  const type = CONTENT[params.type];
  if (!type) return NextResponse.json({ error: "Unknown content type." }, { status: 404 });
  try {
    await requireAdmin();
    const body = await req.json();
    const saved = await type.save(body);
    return NextResponse.json({ ok: true, item: saved });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Save failed." }, { status: e.status || 400 });
  }
}
