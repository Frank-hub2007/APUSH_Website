// PATCH  /api/invites/[id]  — change role or status (admin)
// DELETE /api/invites/[id]  — remove user (admin)
import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";

export async function PATCH(req, { params }) {
  try {
    const admin = await requireAdmin();
    const id = Number(params.id);
    const target = await repo.userById(id);
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const { role, status } = await req.json();

    // Guardrails: don't let an admin lock themselves out.
    if (role !== undefined) {
      if (!["admin", "visitor"].includes(role))
        return NextResponse.json({ error: "Role must be admin or visitor." }, { status: 400 });
      if (target.id === admin.id && role !== "admin")
        return NextResponse.json({ error: "You can't demote yourself." }, { status: 400 });
      const allUsers = await repo.allUsers();
      if (
        target.role === "admin" &&
        role !== "admin" &&
        allUsers.filter((u) => u.role === "admin").length <= 1
      )
        return NextResponse.json({ error: "Can't demote the last admin." }, { status: 400 });
      await repo.setUserRole(id, role);
    }
    if (status !== undefined) {
      if (!["pending", "active", "disabled"].includes(status))
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      await repo.setUserStatus(id, status);
    }
    return NextResponse.json({ ok: true, item: await repo.userById(id) });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 400 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const admin = await requireAdmin();
    const id = Number(params.id);
    const target = await repo.userById(id);
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
    if (target.id === admin.id)
      return NextResponse.json({ error: "You can't delete yourself." }, { status: 400 });
    const allUsers = await repo.allUsers();
    if (target.role === "admin" && allUsers.filter((u) => u.role === "admin").length <= 1)
      return NextResponse.json({ error: "Can't delete the last admin." }, { status: 400 });
    await repo.deleteUser(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: e.status || 400 });
  }
}
