// GET /api/stats — aggregated hotspot + usage analytics (admin only).
import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json(await repo.statsSummary());
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 403 });
  }
}
