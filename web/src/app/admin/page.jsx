"use client";

import { useEffect, useMemo, useState } from "react";
import AccessGate from "@/components/AccessGate";
import { useAuth } from "@/lib/auth";
import periodsData from "@/data/periods.json";
import { apiGet } from "@/lib/api";
import ContentEditor from "@/components/admin/ContentEditor";
import UsersPanel from "@/components/admin/UsersPanel";

const periods = periodsData.periods;
const PERIOD_COLOR = Object.fromEntries(periods.map((p) => [p.num, p.color]));

const CONTENT_TABS = [
  ["events", "Events"],
  ["flashcards", "Flashcards"],
  ["quizzes", "MCQ"],
  ["frq", "LEQ/DBQ/SAQ"],
  ["terms", "Key terms"],
];

// Two-role permission matrix (admin + visitor). Mirrors src/lib/permissions.js.
const PERMISSION_MATRIX = [
  { capability: "Browse the atlas & study content", roles: { visitor: true, admin: true } },
  { capability: "Take quizzes & use flashcards", roles: { visitor: true, admin: true } },
  { capability: "Read LEQ / DBQ / SAQ prompts", roles: { visitor: true, admin: true } },
  { capability: "Create / edit / delete content", roles: { visitor: false, admin: true } },
  { capability: "Invite users & change roles", roles: { visitor: false, admin: true } },
  { capability: "Open the admin panel", roles: { visitor: false, admin: true } },
  { capability: "View the statistics page", roles: { visitor: false, admin: true } },
];

function Bar({ label, value, max, color = "#10233a" }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-32 shrink-0 truncate text-ink-600">{label}</span>
      <div className="h-4 flex-1 overflow-hidden rounded bg-ink-100">
        <div className="h-full rounded" style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: color }} />
      </div>
      <span className="w-10 shrink-0 text-right font-semibold text-ink-800">{value}</span>
    </div>
  );
}

function AdminContent() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [contentType, setContentType] = useState("events");
  const [data, setData] = useState({});

  useEffect(() => {
    Promise.all(
      ["events", "flashcards", "quizzes", "frq"].map((t) =>
        apiGet(`/api/content/${t}`)
          .then((d) => [t, d.items || []])
          .catch(() => [t, []])
      )
    ).then((entries) => setData(Object.fromEntries(entries)));
  }, []);

  const events = data.events || [];
  const flashcards = data.flashcards || [];
  const quizzes = data.quizzes || [];
  const frq = data.frq || [];

  const epp = useMemo(() => {
    const c = {};
    for (let p = 1; p <= 9; p++) c[p] = events.filter((e) => e.period === p).length;
    return c;
  }, [events]);
  const maxEpp = Math.max(...Object.values(epp), 1);

  const parts = useMemo(
    () =>
      periods.map((p) => ({
        period: p.num,
        events: events.filter((e) => e.period === p.num).length,
        flashcards: flashcards.filter((c) => c.period === p.num).length,
        quizzes: quizzes.filter((q) => q.period === p.num).length,
        frq: frq.filter((f) => f.period === p.num).length,
      })),
    [periods, events, flashcards, quizzes, frq]
  );
  const maxPart = Math.max(...parts.flatMap((r) => [r.events, r.flashcards, r.quizzes, r.frq]), 1);

  const review = useMemo(() => {
    const c = {};
    for (const e of [...events, ...frq, ...quizzes]) {
      const s = e.reviewStatus || "seed";
      c[s] = (c[s] || 0) + 1;
    }
    return c;
  }, [events, frq, quizzes]);

  const tabs = [
    ["overview", "Overview"],
    ["content", "Content editor"],
    ["users", "Users"],
    ["perms", "Permissions"],
    ["quality", "Data quality"],
  ];

  if (!user) return null;

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Admin panel</h1>
        <p className="text-sm text-ink-500">
          Signed in as <span className="font-semibold">{user.displayName || user.username || user.email}</span> · role{" "}
          <span className="font-semibold">{user.role}</span>. Manage users, edit content, and review
          data quality. Live hotspot analytics live on the{" "}
          <a href="/stats" className="underline">Statistics</a> page.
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
                : "border-ink-200 bg-surface text-ink-600 hover:border-ink-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">Events per period</h2>
          <div className="space-y-1.5">
            {periods.map((p) => (
              <Bar key={p.num} label={`P${p.num} · ${p.years}`} value={epp[p.num]} max={maxEpp} color={p.color} />
            ))}
          </div>
          <h2 className="mb-3 mt-6 font-serif text-lg font-bold text-ink-900">
            Content per period, by part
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
                    P{r.period}
                  </td>
                  <td>{r.events}</td>
                  <td>{r.flashcards}</td>
                  <td>{r.quizzes}</td>
                  <td>{r.frq}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === "content" && (
        <div className="space-y-3">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {CONTENT_TABS.map(([k, label]) => (
              <button
                key={k}
                onClick={() => setContentType(k)}
                className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium ${
                  contentType === k
                    ? "border-navy bg-navy text-parchment"
                    : "border-ink-200 bg-surface text-ink-600 hover:border-ink-400"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <ContentEditor type={contentType} label={CONTENT_TABS.find(([k]) => k === contentType)[1]} />
        </div>
      )}

      {tab === "users" && <UsersPanel />}

      {tab === "perms" && (
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">Permission matrix</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 text-left text-xs uppercase text-ink-500">
                <th className="py-2">Capability</th>
                <th className="text-center">Visitor</th>
                <th className="text-center">Admin</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.capability} className="border-b border-ink-100">
                  <td className="py-2">{row.capability}</td>
                  <td className="text-center">{row.roles.visitor ? "✓" : "—"}</td>
                  <td className="text-center">{row.roles.admin ? "✓" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === "quality" && (
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
          <h2 className="mb-1 font-serif text-lg font-bold text-ink-900">Data quality (review status)</h2>
          <p className="mb-3 text-xs text-ink-500">Review ladder: seed → checked → reviewed → final.</p>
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
