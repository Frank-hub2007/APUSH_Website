"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api";

export default function UsersPanel() {
  const [users, setUsers] = useState(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("guest");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    apiGet("/api/invites")
      .then((d) => setUsers(d.items || []))
      .catch(() => setUsers([]));

  useEffect(() => {
    load();
  }, []);

  const invite = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiPost("/api/invites", { email, role });
      setEmail("");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (id, newRole) => {
    try {
      await apiPatch(`/api/invites/${id}`, { role: newRole });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleStatus = async (u) => {
    const next = u.status === "disabled" ? "active" : "disabled";
    try {
      await apiPatch(`/api/invites/${u.id}`, { status: next });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (u) => {
    if (!confirm(`Remove ${u.email}?`)) return;
    try {
      await apiDelete(`/api/invites/${u.id}`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
      <h2 className="mb-1 font-serif text-lg font-bold text-ink-900">Users & invites</h2>
      <p className="mb-3 text-xs text-ink-500">
        Invite by email; new users choose a password at <strong>/login → Claim invite</strong>.
        Roles: <strong>admin</strong> (full control) or <strong>guest</strong> (read + interact).
      </p>

      <form onSubmit={invite} className="mb-4 flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="name@school.edu"
            className="w-64 rounded-md border border-ink-200 px-2.5 py-1.5 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase text-ink-600">Role</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-md border border-ink-200 px-2.5 py-1.5 text-sm"
          >
            <option value="guest">guest</option>
            <option value="admin">admin</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-navy px-3 py-1.5 text-sm font-semibold text-parchment hover:bg-ink-800 disabled:opacity-50"
        >
          {busy ? "Inviting…" : "Send invite"}
        </button>
        {error && <p className="w-full text-xs text-garnet">{error}</p>}
      </form>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ink-200 text-left text-xs uppercase text-ink-500">
            <th className="py-2">Email</th>
            <th>Role</th>
            <th>Status</th>
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {(users || []).map((u) => (
            <tr key={u.id} className="border-b border-ink-100 align-middle">
              <td className="py-2">{u.email}</td>
              <td>
                <select
                  value={u.role}
                  onChange={(e) => changeRole(u.id, e.target.value)}
                  className="rounded-md border border-ink-200 px-1.5 py-0.5 text-xs"
                >
                  <option value="guest">guest</option>
                  <option value="admin">admin</option>
                </select>
              </td>
              <td>
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                    u.status === "active"
                      ? "bg-emerald-100 text-emerald-800"
                      : u.status === "pending"
                      ? "bg-gold/20 text-ink-800"
                      : "bg-ink-100 text-ink-500"
                  }`}
                >
                  {u.status}
                </span>
              </td>
              <td className="text-right">
                <button
                  onClick={() => toggleStatus(u)}
                  className="mr-2 text-xs text-ink-600 hover:underline"
                >
                  {u.status === "disabled" ? "activate" : "disable"}
                </button>
                <button
                  onClick={() => remove(u)}
                  className="text-xs text-garnet hover:underline"
                >
                  remove
                </button>
              </td>
            </tr>
          ))}
          {users && users.length === 0 && (
            <tr>
              <td colSpan={4} className="py-4 text-center text-xs text-ink-400">
                No users yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
