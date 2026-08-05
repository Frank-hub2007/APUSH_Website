"use client";

import { Fragment, useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api";

export default function UsersPanel() {
  const [users, setUsers] = useState(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("visitor");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pwFor, setPwFor] = useState(null); // user id whose password is being edited
  const [pwVal, setPwVal] = useState("");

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
    if (!confirm(`Remove ${u.username || u.email}?`)) return;
    try {
      await apiDelete(`/api/invites/${u.id}`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const startPw = (u) => {
    setError("");
    setPwFor(u.id);
    setPwVal("");
  };

  const savePw = async (u) => {
    setError("");
    if (pwVal.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    try {
      await apiPost(`/api/invites/${u.id}/password`, { password: pwVal });
      setPwFor(null);
      setPwVal("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
      <h2 className="mb-1 font-serif text-lg font-bold text-ink-900">Users & invites</h2>
      <p className="mb-3 text-xs text-ink-500">
        Anyone can self-sign-up at <strong>/signup</strong> as a visitor. Here you can change a
        user&apos;s role, status, or password (including your own). Roles:{" "}
        <strong>admin</strong> (full control) or <strong>visitor</strong> (read + interact).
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
            <option value="visitor">visitor</option>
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
            <th className="py-2">User</th>
            <th>Role</th>
            <th>Status</th>
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {(users || []).map((u) => (
            <Fragment key={u.id}>
              <tr className="border-b border-ink-100 align-middle">
                <td className="py-2">
                  <div className="font-medium">{u.displayName || u.username || u.email}</div>
                  {u.displayName && (
                    <div className="text-[11px] text-ink-400">@{u.username || u.email}</div>
                  )}
                </td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="rounded-md border border-ink-200 px-1.5 py-0.5 text-xs"
                  >
                    <option value="visitor">visitor</option>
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
                    onClick={() => startPw(u)}
                    className="mr-2 text-xs text-ink-600 hover:underline"
                  >
                    password
                  </button>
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
              {pwFor === u.id && (
                <tr className="border-b border-ink-100 bg-ink-50">
                  <td colSpan={4} className="px-3 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink-700">
                        New password for {u.username || u.email}:
                      </span>
                      <input
                        type="password"
                        value={pwVal}
                        onChange={(e) => setPwVal(e.target.value)}
                        placeholder="At least 8 characters"
                        minLength={8}
                        className="w-56 rounded-md border border-ink-200 px-2.5 py-1.5 text-sm"
                        autoFocus
                      />
                      <button
                        onClick={() => savePw(u)}
                        className="rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-parchment hover:bg-ink-800"
                      >
                        Save password
                      </button>
                      <button
                        onClick={() => {
                          setPwFor(null);
                          setPwVal("");
                        }}
                        className="text-xs text-ink-500 hover:underline"
                      >
                        cancel
                      </button>
                      {error && <span className="text-xs text-garnet">{error}</span>}
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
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
