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

export default function AtlasApp() {
  const [events, setEvents] = useState(null);
  const [from, setFrom] = useState(1400);
  const [to, setTo] = useState(2030);
  const [period, setPeriod] = useState("all");
  const [query, setQuery] = useState("");
  const [themes, setThemes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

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

  if (!events) {
    return <div className="grid h-40 place-items-center text-sm text-ink-400">Loading atlas…</div>;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Controls */}
      <aside className="space-y-4 lg:col-span-3">
        <TimelineSlider from={from} to={to} onChange={({ from, to }) => { setFrom(from); setTo(to); }} />
        <div className="rounded-lg border border-ink-200 bg-white/70 p-4">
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
        <div className="rounded-lg border border-ink-200 bg-white/70 p-3 text-xs text-ink-500">
          <p>
            <span className="font-semibold text-ink-700">How to use:</span> drag the
            timeline, pick a period, and search by keyword. Click any marker to read
            what happened there and why it matters.
          </p>
        </div>
      </aside>

      {/* Map */}
      <section className="lg:col-span-6">
        <div className="h-[60vh] overflow-hidden rounded-lg border border-ink-200 shadow-sm lg:h-[78vh]">
          <AtlasMap filtered={filtered} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
      </section>

      {/* Drawer */}
      <aside className="lg:col-span-3">
        <div className="h-[60vh] overflow-hidden rounded-lg border border-ink-200 bg-white shadow-sm lg:h-[78vh]">
          <EventDrawer event={selected} onClose={() => setSelectedId(null)} />
        </div>
      </aside>
    </div>
  );
}

