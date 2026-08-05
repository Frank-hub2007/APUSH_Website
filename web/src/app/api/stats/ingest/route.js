// POST /api/stats/ingest — fire-and-forget analytics from the client.
// Any signed-in user (guest or admin) may write; only the type/target/period
// fields are accepted. Mutation content is not involved, so this stays light.
import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

export async function POST(req) {
  try {
    await getCurrentUser(); // ensures a valid session
    const { type, target, period } = await req.json();
    if (!["event_focus", "page_view", "session_start"].includes(type)) {
      return NextResponse.json({ error: "Invalid event type." }, { status: 400 });
    }
    await repo.recordStat({
      type,
      target: target ? String(target).slice(0, 120) : null,
      period: Number.isInteger(period) ? period : null,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
}
