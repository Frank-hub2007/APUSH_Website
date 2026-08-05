"use client";

import periodsData from "@/data/periods.json";

const PERIOD_BY_NUM = Object.fromEntries(periodsData.periods.map((p) => [p.num, p]));
const THEME_BY_CODE = Object.fromEntries(periodsData.themes.map((t) => [t.code, t]));

const STATUS_STYLES = {
  seed: "bg-ink-100 text-ink-600",
  checked: "bg-blue-100 text-blue-800",
  reviewed: "bg-emerald-100 text-emerald-800",
  final: "bg-gold/20 text-ink-900",
};

export default function EventDrawer({ event, onClose }) {
  if (!event) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center text-ink-500">
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-ink-100 text-2xl">
          📍
        </div>
        <p className="text-sm">
          Select a marker on the map, or filter and search above, to read about an
          event.
        </p>
      </div>
    );
  }

  const p = PERIOD_BY_NUM[event.period];

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-2 border-b border-ink-200 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2 py-0.5 text-xs font-semibold text-white"
              style={{ backgroundColor: p?.color }}
            >
              Period {event.period} · {p?.years}
            </span>
            <span className="font-serif text-sm font-semibold text-goldstrong">{event.year}</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                STATUS_STYLES[event.reviewStatus] || STATUS_STYLES.seed
              }`}
            >
              {event.reviewStatus}
            </span>
          </div>
          <h2 className="mt-1 font-serif text-xl font-bold leading-tight text-ink-900">
            {event.title}
          </h2>
          <p className="mt-0.5 text-xs text-ink-500">📍 {event.city}</p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm leading-relaxed">
        <section>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">
            What happened
          </h3>
          <p className="text-ink-800">{event.description}</p>
        </section>

        <section>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">
            Why it matters
          </h3>
          <p className="text-ink-800">{event.significance}</p>
        </section>

        <section>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">
            AP themes
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(event.apTheme || []).map((code) => (
              <span
                key={code}
                title={THEME_BY_CODE[code]?.name}
                className="rounded-md border border-ink-200 bg-surface px-2 py-0.5 text-xs"
              >
                <span className="font-semibold">{code}</span> ·{" "}
                {THEME_BY_CODE[code]?.name}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-md bg-ink-50 p-3 text-xs text-ink-600">
          <span className="font-semibold text-ink-700">Coordinates:</span>{" "}
          {event.lat.toFixed(4)}, {event.lng.toFixed(4)}
          <br />
          <span className="font-semibold text-ink-700">Source:</span> {event.sources}
        </section>
      </div>
    </div>
  );
}
