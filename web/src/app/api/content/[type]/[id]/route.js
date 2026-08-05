// PATCH /api/content/[type]/[id]  — update (admin)
// DELETE /api/content/[type]/[id]  — remove (admin)
import { NextResponse } from "next/server";
import { CONTENT } from "@/lib/content/registry";
import { requireAdmin } from "@/lib/auth/session";

export async function PATCH(req, { params }) {
  const type = CONTENT[params.type];
  if (!type) return NextResponse.json({ error: "Unknown content type." }, { status: 404 });
  try {
    await requireAdmin();
    const body = await req.json();
    // Preserve the id from the path (quizzes use numeric ids).
    const saved = await type.save({ ...body, id: params.id });
    return NextResponse.json({ ok: true, item: saved });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Update failed." }, { status: e.status || 400 });
  }
}

export async function DELETE(_req, { params }) {
  const type = CONTENT[params.type];
  if (!type) return NextResponse.json({ error: "Unknown content type." }, { status: 404 });
  try {
    await requireAdmin();
    await type.remove(params.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Delete failed." }, { status: e.status || 400 });
  }
}
