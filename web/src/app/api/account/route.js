// PATCH /api/account — self-service profile update for the signed-in user.
// Only the requesting user's OWN record is touched; role/status/username are
// never changeable here. Currently supports { displayName }.
import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

export async function PATCH(req) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (Object.prototype.hasOwnProperty.call(body, "displayName")) {
    let name = String(body.displayName ?? "").trim();
    if (name.length > 40) {
      return NextResponse.json({ error: "Display name must be 40 characters or fewer." }, { status: 400 });
    }
    await repo.setUserDisplayName(user.id, name || null);
  }

  const fresh = await repo.userById(user.id);
  return NextResponse.json({
    ok: true,
    user: {
      email: fresh.email,
      username: fresh.username,
      displayName: fresh.display_name ?? null,
      role: fresh.role,
    },
  });
}
