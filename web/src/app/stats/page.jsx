"use client";

import { useEffect, useState } from "react";
import AccessGate from "@/components/AccessGate";
import periodsData from "@/data/periods.json";
import { apiGet } from "@/lib/api";

const periods = periodsData.periods;
const PERIOD_COLOR = Object.fromEntries(periods.map((p) => [p.num, p.color]));

function Bar({ label, value, max, color = "#10233a", sub = "" }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-44 shrink-0 truncate text-ink-600" title={label}>
        {label}
        {sub && <span className="ml-1 text-ink-400">{sub}</span>}
      </span>
      <div className="h-4 flex-1 overflow-hidden rounded bg-ink-100">
        <div className="h-full rounded" style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: color }} />
      </div>
      <span className="w-12 shrink-0 text-right font-semibold text-ink-800">{value}</span>
    </div>
  );
}

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-ink-200 bg-surface p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</p>
      <p className="mt-1 font-serif text-3xl font-bold text-ink-900">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-ink-400">{hint}</p>}
    </div>
  );
}

function fmtDay(day) {
  const d = new Date(Number(day) * 86400 * 1000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

function StatsContent() {
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    apiGet("/api/stats").then(setStats).catch(() => setStats(null));
    apiGet("/api/content/events")
      .then((d) => setEvents(d.items || []))
      .catch(() => setEvents([]));
  }, []);

  if (!stats) {
    return (
      <div className="space-y-5">
        <Header />
        <p className="rounded-lg border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
          No analytics yet. As guests browse the site and open events, usage and hotspot data will
          appear here.
        </p>
      </div>
    );
  }

  const eventById = Object.fromEntries(events.map((e) => [e.id, e]));
  const totals = stats.totals || {};
  const sessions = totals.session_start || 0;
  const pageViews = totals.page_view || 0;
  const focuses = totals.event_focus || 0;

  const topEvents = (stats.eventFocus || []).filter((r) => eventById[r.target]);
  const maxEvent = Math.max(...topEvents.map((r) => r.n), 1);

  const perPeriod = periods.map((p) => ({
    num: p.num,
    n: (stats.perPeriod || []).find((r) => r.period === p.num)?.n || 0,
  }));
  const maxPeriod = Math.max(...perPeriod.map((r) => r.n), 1);

  const routes = stats.pageViews || [];
  const maxRoute = Math.max(...routes.map((r) => r.n), 1);

  const daily = stats.daily || [];
  const maxDaily = Math.max(...daily.map((r) => r.n), 1);

  return (
    <div className="space-y-5">
      <Header />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Sessions" value={sessions} hint="browser sessions started" />
        <Stat label="Page views" value={pageViews} hint="total route loads" />
        <Stat label="Event focus" value={focuses} hint="atlas events opened" />
      </div>

      {daily.length > 0 && (
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">Page views — last 14 days</h2>
          <div className="space-y-1.5">
            {daily.map((r) => (
              <Bar key={r.day} label={fmtDay(r.day)} value={r.n} max={maxDaily} color="#525e77" />
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">Event focus per period</h2>
          <div className="space-y-1.5">
            {perPeriod.map((r) => (
              <Bar
                key={r.num}
                label={`P${r.num} · ${periods.find((p) => p.num === r.num)?.years}`}
                value={r.n}
                max={maxPeriod}
                color={PERIOD_COLOR[r.num]}
              />
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">Page views per route</h2>
          <div className="space-y-1.5">
            {routes.length ? (
              routes.map((r) => (
                <Bar key={r.target} label={r.target} value={r.n} max={maxRoute} color="#b7892f" />
              ))
            ) : (
              <p className="text-xs text-ink-400">No page views recorded yet.</p>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h2 className="mb-1 font-serif text-lg font-bold text-ink-900">Top events by focus</h2>
        <p className="mb-3 text-xs text-ink-500">Which atlas events users open most.</p>
        {topEvents.length ? (
          <div className="space-y-1.5">
            {topEvents.map((r) => {
              const ev = eventById[r.target];
              return (
                <Bar
                  key={r.target}
                  label={ev.title}
                  sub={`P${ev.period}`}
                  value={r.n}
                  max={maxEvent}
                  color={PERIOD_COLOR[ev.period]}
                />
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-ink-400">No event opens recorded yet.</p>
        )}
      </section>
    </div>
  );
}

function Header() {
  return (
    <header className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
      <h1 className="font-serif text-2xl font-bold text-ink-900">Statistics</h1>
      <p className="text-sm text-ink-500">
        Site-wide usage and content hotspots, aggregated from signed-in sessions. Per-event and
        per-period focus, plus page-view trends.
      </p>
    </header>
  );
}

export default function StatsPage() {
  return (
    <AccessGate mode="admin">
      <StatsContent />
    </AccessGate>
  );
}
