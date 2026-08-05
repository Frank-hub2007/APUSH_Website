"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import periodsData from "@/data/periods.json";
import { filterEvents } from "@/lib/filterEvents";
import { apiGet } from "@/lib/api";
import FilterPanel from "./FilterPanel";
import TimelineSlider from "./TimelineSlider";
import EventDrawer from "./EventDrawer";

// Leaflet uses window; load the map client-side only.
const AtlasMap = dynamic(() => import("./AtlasMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center bg-ink-50 text-sm text-ink-500">
      Loading map…
    </div>
  ),
});

const PERIOD_COLOR = Object.fromEntries(periodsData.periods.map((p) => [p.num, p.color]));
const snippet = (s) => (String(s || "").split(/[.!?]/)[0] || "").slice(0, 90);

export default function AtlasApp() {
  const [events, setEvents] = useState(null);
  const [from, setFrom] = useState(1400);
  const [to, setTo] = useState(2030);
  const [period, setPeriod] = useState("all");
  const [query, setQuery] = useState("");
  const [themes, setThemes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [fitSignal, setFitSignal] = useState(0);

  useEffect(() => {
    apiGet("/api/content/events")
      .then((d) => setEvents(d.items || []))
      .catch(() => setEvents([]));
  }, []);

  const filtered = useMemo(
    () => (events ? filterEvents(events, { startYear: from, endYear: to, period, query, themes }) : []),
    [events, from, to, period, query, themes]
  );

  const selected = useMemo(
    () => (events ? events.find((e) => e.id === selectedId) : null) || null,
    [events, selectedId]
  );

  // When a search narrows to exactly one event, surface its explanation
  // automatically (instead of just panning the map to it).
  useEffect(() => {
    if (filtered.length === 1) setSelectedId(filtered[0].id);
  }, [filtered]);

  if (!events) {
    return <div className="grid h-40 place-items-center text-sm text-ink-400">Loading atlas…</div>;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Controls + results */}
      <aside className="space-y-4 lg:col-span-3">
        <TimelineSlider from={from} to={to} onChange={({ from, to }) => { setFrom(from); setTo(to); }} />
        <div className="rounded-lg border border-ink-200 bg-surface/70 p-4">
          <FilterPanel
            period={period}
            query={query}
            themes={themes}
            count={filtered.length}
            total={events.length}
            onPeriod={setPeriod}
            onQuery={setQuery}
            onThemes={setThemes}
          />
        </div>

        {/* Results list — the explanation-first surface for search/filter. */}
        <div className="rounded-lg border border-ink-200 bg-surface/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-600">
              Results · {filtered.length}
            </span>
            <button
              onClick={() => setFitSignal((n) => n + 1)}
              className="text-[11px] font-medium text-navy hover:underline"
            >
              Fit on map
            </button>
          </div>
          <div className="max-h-[42vh] space-y-1 overflow-y-auto pr-1 lg:max-h-[54vh]">
            {filtered.map((e) => {
              const active = e.id === selectedId;
              return (
                <button
                  key={e.id}
                  onClick={() => setSelectedId(e.id)}
                  className={`block w-full rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                    active ? "border-navy bg-navy/5" : "border-transparent hover:border-ink-200 hover:bg-ink-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: PERIOD_COLOR[e.period] }}
                    />
                    <span className="truncate text-xs font-semibold text-ink-900">{e.title}</span>
                    <span className="ml-auto shrink-0 font-serif text-[11px] text-goldstrong">{e.year}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 pl-4 text-[11px] leading-snug text-ink-500">
                    {snippet(e.description)}
                  </p>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="rounded-md bg-ink-50 p-3 text-center text-xs text-ink-400">
                No events match — try clearing a filter.
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Map */}
      <section className="lg:col-span-6">
        <div className="h-[60vh] overflow-hidden rounded-lg border border-ink-200 shadow-sm lg:h-[78vh]">
          <AtlasMap
            filtered={filtered}
            selectedId={selectedId}
            period={period}
            fitSignal={fitSignal}
            onSelect={setSelectedId}
          />
        </div>
      </section>

      {/* Drawer */}
      <aside className="lg:col-span-3">
        <div className="h-[60vh] overflow-hidden rounded-lg border border-ink-200 bg-surface shadow-sm lg:h-[78vh]">
          <EventDrawer event={selected} onClose={() => setSelectedId(null)} />
        </div>
      </aside>
    </div>
  );
}
