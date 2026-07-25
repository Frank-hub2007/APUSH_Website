"use client";

import periodsData from "@/data/periods.json";

const THEMES = periodsData.themes;

export default function FilterPanel({
  period,
  query,
  themes,
  count,
  total,
  onPeriod,
  onQuery,
  onThemes,
}) {
  const toggleTheme = (code) => {
    const has = themes.includes(code);
    onThemes(has ? themes.filter((t) => t !== code) : [...themes, code]);
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <div>
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
          Search
        </label>
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Event, place, person, theme, or keyword…"
          className="w-full rounded-md border border-ink-200 bg-surface px-3 py-2 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
        />
      </div>

      {/* Period filter */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-600">
            Period
          </span>
          <span className="text-xs text-ink-500">
            {count} of {total} events
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onPeriod("all")}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              period === "all"
                ? "border-navy bg-navy text-parchment"
                : "border-ink-200 bg-surface text-ink-700 hover:border-ink-400"
            }`}
          >
            All
          </button>
          {periodsData.periods.map((p) => {
            const active = Number(period) === p.num;
            return (
              <button
                key={p.num}
                onClick={() => onPeriod(active ? "all" : p.num)}
                title={`${p.years} · ${p.name}`}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-transparent text-white"
                    : "border-ink-200 bg-surface text-ink-700 hover:border-ink-400"
                }`}
                style={active ? { backgroundColor: p.color } : undefined}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                P{p.num}
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme filter */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-600">
          AP Theme
        </span>
        <div className="flex flex-wrap gap-1.5">
          {THEMES.map((t) => {
            const active = themes.includes(t.code);
            return (
              <button
                key={t.code}
                onClick={() => toggleTheme(t.code)}
                title={t.name}
                className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? "border-gold bg-gold/15 text-ink-900"
                    : "border-ink-200 bg-surface text-ink-500 hover:border-ink-400"
                }`}
              >
                <span className="font-semibold">{t.code}</span>{" "}
                <span className="hidden sm:inline">{t.name}</span>
              </button>
            );
          })}
          {themes.length > 0 && (
            <button
              onClick={() => onThemes([])}
              className="rounded-full px-2 py-1 text-xs text-garnet underline-offset-2 hover:underline"
            >
              clear themes
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
