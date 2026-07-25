"use client";

import { MIN_YEAR, MAX_YEAR } from "@/lib/filterEvents";

const PRESETS = [
  { label: "All history", from: 1400, to: 2030 },
  { label: "Colonial era", from: 1491, to: 1754 },
  { label: "Revolution & Republic", from: 1754, to: 1800 },
  { label: "Civil War era", from: 1844, to: 1877 },
  { label: "Gilded Age", from: 1865, to: 1898 },
  { label: "World Wars", from: 1890, to: 1945 },
  { label: "Cold War", from: 1945, to: 1980 },
  { label: "Modern", from: 1980, to: 2030 },
];

export default function TimelineSlider({ from, to, onChange }) {
  const set = (next) => onChange({ from: next.from, to: next.to });

  const clamp = (val) => Math.max(MIN_YEAR, Math.min(MAX_YEAR, Number(val) || 0));

  return (
    <div className="rounded-lg border border-ink-200 bg-surface/70 p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-serif text-sm font-semibold uppercase tracking-wide text-ink-700">
          Timeline
        </h3>
        <p className="font-serif text-lg font-semibold text-navy">
          {from} <span className="text-ink-400">→</span> {to}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-600">From year</span>
          <input
            type="range"
            className="timeline w-full"
            min={MIN_YEAR}
            max={MAX_YEAR}
            value={from}
            onChange={(e) => {
              const v = clamp(e.target.value);
              set({ from: Math.min(v, to), to });
            }}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-600">To year</span>
          <input
            type="range"
            className="timeline w-full"
            min={MIN_YEAR}
            max={MAX_YEAR}
            value={to}
            onChange={(e) => {
              const v = clamp(e.target.value);
              set({ from, to: Math.max(v, from) });
            }}
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => {
          const active = p.from === from && p.to === to;
          return (
            <button
              key={p.label}
              onClick={() => set({ from: p.from, to: p.to })}
              className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                active
                  ? "border-navy bg-navy text-parchment"
                  : "border-ink-200 bg-surface text-ink-600 hover:border-ink-400"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
