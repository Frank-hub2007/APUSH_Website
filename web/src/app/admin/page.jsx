"use client";

import { useState } from "react";
import AccessGate from "@/components/AccessGate";
import { useAuth } from "@/lib/auth";
import inviteList from "@/data/inviteList.json";
import periodsData from "@/data/periods.json";
import {
  eventsPerPeriod,
  eventsPerTheme,
  contentPerPart,
  topEventsByClicks,
  reviewBreakdown,
  PERMISSION_MATRIX,
} from "@/lib/stats";

const periods = periodsData.periods;
const PERIOD_COLOR = Object.fromEntries(periods.map((p) => [p.num, p.color]));

function Bar({ label, value, max, color = "#10233a", suffix = "" }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-28 shrink-0 truncate text-ink-600">{label}</span>
      <div className="h-4 flex-1 overflow-hidden rounded bg-ink-100">
        <div
          className="h-full rounded"
          style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-10 shrink-0 text-right font-semibold text-ink-800">
        {value}
        {suffix}
      </span>
    </div>
  );
}

function AdminContent() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");

  if (!user) return null; // guarded by AccessGate; defensive
  const tabs = [
    ["overview", "Hotspot stats"],
    ["content", "Content by part"],
    ["events", "Top events"],
    ["users", "Users"],
    ["perms", "Permissions"],
    ["quality", "Data quality"],
  ];

  const epp = eventsPerPeriod();
  const ept = eventsPerTheme();
  const parts = contentPerPart();
  const top = topEventsByClicks();
  const review = reviewBreakdown();
  const maxPeriod = Math.max(...Object.values(epp), 1);
  const maxTheme = Math.max(...Object.values(ept), 1);
  const maxPart = Math.max(...parts.flatMap((r) => [r.events, r.flashcards, r.quizzes, r.frq]), 1);

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Admin panel</h1>
        <p className="text-sm text-ink-500">
          Signed in as <span className="font-semibold">{user.email}</span> · role{" "}
          <span className="font-semibold">{user.role}</span>. Statistics are
          computed live from the dataset; per-event clicks are tracked locally in
          this browser.
        </p>
      </header>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium ${
              tab === k
                ? "border-navy bg-navy text-parchment"
                : "border-ink-200 bg-white text-ink-600 hover:border-ink-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">
              Events per period
            </h2>
            <div className="space-y-1.5">
              {periods.map((p) => (
                <Bar
                  key={p.num}
                  label={`P${p.num} · ${p.years}`}
                  value={epp[p.num]}
                  max={maxPeriod}
                  color={p.color}
                />
              ))}
            </div>
          </section>
          <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">
              Events per AP theme (topic)
            </h2>
            <div className="space-y-1.5">
              {periodsData.themes.map((t) => (
                <Bar
                  key={t.code}
                  label={`${t.code} · ${t.name}`}
                  value={ept[t.code] || 0}
                  max={maxTheme}
                  color="#b7892f"
                />
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "content" && (
        <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">
            Content per period, by part of the site
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 text-left text-xs uppercase text-ink-500">
                <th className="py-2">Period</th>
                <th>Events</th>
                <th>Flashcards</th>
                <th>MCQ</th>
                <th>FRQ</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((r) => (
                <tr key={r.period} className="border-b border-ink-100">
                  <td className="py-2 font-medium">
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle"
                      style={{ backgroundColor: PERIOD_COLOR[r.period] }}
                    />
                    {r.label}
                  </td>
                  <td>{r.events}</td>
                  <td>{r.flashcards}</td>
                  <td>{r.quizzes}</td>
                  <td>{r.frq}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 space-y-1.5">
            {parts.map((r) => (
              <Bar
                key={r.period}
                label={`${r.label} events`}
                value={r.events}
                max={maxPart}
                color={PERIOD_COLOR[r.period]}
              />
            ))}
          </div>
        </section>
      )}

      {tab === "events" && (
        <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 font-serif text-lg font-bold text-ink-900">
            Top events by clicks
          </h2>
          <p className="mb-3 text-xs text-ink-500">
            Clicks are recorded when a marker is opened on the atlas (stored in
            this browser).
          </p>
          {top.length === 0 ? (
            <p className="rounded-md bg-ink-50 p-4 text-sm text-ink-500">
              No clicks yet. Open some events on the{" "}
              <a href="/" className="underline">atlas</a> to see hotspot data here.
            </p>
          ) : (
            <div className="space-y-1.5">
              {top.map((t) => (
                <Bar
                  key={t.id}
                  label={`P${t.period} · ${t.title}`}
                  value={t.clicks}
                  max={top[0].clicks}
                  color={PERIOD_COLOR[t.period]}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "users" && (
        <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">
            Users & invites
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 text-left text-xs uppercase text-ink-500">
                <th className="py-2">Email</th>
                <th>Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {inviteList.map((u) => (
                <tr key={u.email} className="border-b border-ink-100">
                  <td className="py-2">{u.email}</td>
                  <td>
                    <span className="rounded bg-ink-100 px-1.5 py-0.5 text-xs font-semibold">
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`text-xs ${
                        u.active ? "text-emerald-700" : "text-ink-400"
                      }`}
                    >
                      {u.active ? "active" : "deactivated"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-ink-400">
            Invite list is stored in{" "}
            <code className="rounded bg-ink-100 px-1">src/data/inviteList.json</code>.
            Managing users (add/remove/role change) requires the planned backend.
          </p>
        </section>
      )}

      {tab === "perms" && (
        <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">
            Permission matrix
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 text-left text-xs uppercase text-ink-500">
                <th className="py-2">Capability</th>
                <th className="text-center">Reader</th>
                <th className="text-center">Contributor</th>
                <th className="text-center">Admin</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.capability} className="border-b border-ink-100">
                  <td className="py-2">{row.capability}</td>
                  <td className="text-center">{row.roles.reader ? "✓" : "—"}</td>
                  <td className="text-center">{row.roles.contributor ? "✓" : "—"}</td>
                  <td className="text-center">{row.roles.admin ? "✓" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === "quality" && (
        <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 font-serif text-lg font-bold text-ink-900">
            Data quality (review status)
          </h2>
          <p className="mb-3 text-xs text-ink-500">
            Review ladder: seed → checked → reviewed → final.
          </p>
          <div className="space-y-1.5">
            {["seed", "checked", "reviewed", "final"].map((s) => (
              <Bar
                key={s}
                label={s}
                value={review[s] || 0}
                max={Math.max(...Object.values(review), 1)}
                color="#5b3a87"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <AccessGate mode="admin">
      <AdminContent />
    </AccessGate>
  );
}
