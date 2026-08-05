"use client";

import { useEffect, useMemo, useState } from "react";
import periodsData from "@/data/periods.json";
import FigureCard from "@/components/FigureCard";
import WikiImage from "@/components/WikiImage";
import { apiGet } from "@/lib/api";

const { periods, themes } = periodsData;
const THEME_BY_CODE = Object.fromEntries(themes.map((t) => [t.code, t]));

// Normalize a term for matching: lowercase, strip ALL punctuation (so
// "Bacon's" == "Bacon's" and "13th, 14th, 15th" matches regardless of
// apostrophe style or separators), collapse spaces.
const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Best-effort lookup of a key term's definition in a period's term pool.
// Handles compound keyTerms like "Puritans / 'city upon a hill'" by trying the
// full string, each slash-segment, then a contains match.
function resolveTerm(keyTerm, pool) {
  const full = norm(keyTerm);
  const segs = String(keyTerm).split("/").map(norm).filter(Boolean);
  let hit =
    pool.find((t) => norm(t.term) === full) ||
    pool.find((t) => segs.includes(norm(t.term)));
  if (hit) return hit;
  const first = segs[0] || full;
  if (first.length < 3) return null;
  const candidates = pool.filter((t) => {
    const n = norm(t.term);
    return n.includes(first) || first.includes(n);
  });
  if (candidates.length) {
    candidates.sort((a, b) => norm(b.term).length - norm(a.term).length);
    return candidates[0];
  }
  return null;
}

// A representative Wikipedia article whose lead image illustrates each period.
const PERIOD_WIKI = {
  1: "Columbian Exchange",
  2: "Thirteen Colonies",
  3: "American Revolution",
  4: "Manifest destiny",
  5: "American Civil War",
  6: "Gilded Age",
  7: "Great Depression in the United States",
  8: "Civil rights movement",
  9: "History of the United States (1991–2008)",
};

const FIGURES = {
  1: [
    { title: "Christopher Columbus", label: "Columbus" },
    { title: "Hernán Cortés", label: "Cortés" },
    { title: "Pocahontas", label: "Pocahontas" },
  ],
  2: [
    { title: "John Smith (explorer)", label: "John Smith" },
    { title: "Anne Hutchinson", label: "Anne Hutchinson" },
    { title: "William Penn", label: "William Penn" },
  ],
  3: [
    { title: "George Washington", label: "Washington" },
    { title: "Thomas Jefferson", label: "Jefferson" },
    { title: "Alexander Hamilton", label: "Hamilton" },
  ],
  4: [
    { title: "Andrew Jackson", label: "Jackson" },
    { title: "Elizabeth Cady Stanton", label: "Stanton" },
    { title: "Henry Clay", label: "Henry Clay" },
  ],
  5: [
    { title: "Abraham Lincoln", label: "Lincoln" },
    { title: "Frederick Douglass", label: "Douglass" },
    { title: "Robert E. Lee", label: "Lee" },
  ],
  6: [
    { title: "Andrew Carnegie", label: "Carnegie" },
    { title: "Booker T. Washington", label: "Booker T. Washington" },
    { title: "Jane Addams", label: "Jane Addams" },
  ],
  7: [
    { title: "Theodore Roosevelt", label: "T. Roosevelt" },
    { title: "Franklin D. Roosevelt", label: "FDR" },
    { title: "Jane Addams", label: "Jane Addams" },
  ],
  8: [
    { title: "Martin Luther King Jr.", label: "MLK" },
    { title: "John F. Kennedy", label: "JFK" },
    { title: "Lyndon B. Johnson", label: "LBJ" },
  ],
  9: [
    { title: "Ronald Reagan", label: "Reagan" },
    { title: "Barack Obama", label: "Obama" },
    { title: "Bill Clinton", label: "Clinton" },
  ],
};

export default function PeriodsPage() {
  const [active, setActive] = useState(1);
  const [terms, setTerms] = useState([]);
  const [selected, setSelected] = useState(null); // { keyTerm, definition, source }
  const p = periods.find((x) => x.num === active);

  useEffect(() => {
    apiGet("/api/content/terms")
      .then((d) => setTerms(d.items || []))
      .catch(() => setTerms([]));
  }, []);

  // Clear the detail panel when switching periods.
  useEffect(() => {
    setSelected(null);
  }, [active]);

  const pool = useMemo(() => terms.filter((t) => t.period === active), [terms, active]);
  // Resolve each key term to its glossary definition once per period.
  const resolved = useMemo(() => {
    const map = new Map();
    for (const k of p.keyTerms) map.set(k, resolveTerm(k, pool));
    return map;
  }, [p, pool]);

  const pick = (keyTerm) => {
    const hit = resolved.get(keyTerm);
    setSelected({
      keyTerm,
      definition: hit?.definition || null,
      source: hit?.source || null,
    });
  };

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Periods</h1>
        <p className="text-sm text-ink-500">
          College-Board-aligned overviews, key terms, and themes for each of the
          nine APUSH periods. Pick a period to begin.
        </p>
      </header>

      {/* Period tab strip */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto rounded-lg border border-ink-200 bg-surface p-2">
        {periods.map((x) => {
          const on = x.num === active;
          return (
            <button
              key={x.num}
              onClick={() => setActive(x.num)}
              className={`flex shrink-0 flex-col items-start rounded-md border px-3 py-1.5 text-left transition-colors ${
                on ? "border-transparent text-white" : "border-ink-200 hover:border-ink-400"
              }`}
              style={on ? { backgroundColor: x.color } : undefined}
            >
              <span className="font-serif text-sm font-bold">
                Period {x.num} <span className="opacity-70">· {x.years}</span>
              </span>
              <span className={`text-[11px] ${on ? "text-white/85" : "text-ink-500"}`}>
                {x.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active period content */}
      <div key={p.num} className="animate-fade-in grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section
            className="overflow-hidden rounded-xl border border-ink-200 bg-surface shadow-sm"
            style={{ borderTopColor: p.color, borderTopWidth: 4 }}
          >
            <WikiImage
              key={p.num}
              title={PERIOD_WIKI[p.num]}
              label={`${p.name} (${p.years})`}
              height="h-36"
            />
            <div className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-2xl font-bold text-ink-900">
                Period {p.num}: {p.name}
              </h2>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                style={{ backgroundColor: p.color }}
              >
                {p.years}
              </span>
            </div>
            <p className="mt-1 text-sm italic text-ink-500">{p.lens}</p>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-800">
              {p.overview.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            </div>
          </section>

          <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
            <h3 className="mb-1 font-serif text-lg font-bold text-ink-900">Key terms</h3>
            <p className="mb-3 text-xs text-ink-500">
              Click a term to read its definition in the panel on the right.
            </p>
            <div className="flex flex-wrap gap-2">
              {p.keyTerms.map((t) => {
                const hasDetail = !!resolved.get(t);
                const on = selected?.keyTerm === t;
                return (
                  <button
                    key={t}
                    onClick={() => pick(t)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      on
                        ? "border-navy bg-navy/5 text-ink-900"
                        : hasDetail
                        ? "border-gold/40 bg-gold/5 text-ink-800 hover:border-gold hover:bg-gold/10"
                        : "border-ink-200 bg-ink-50 text-ink-600 hover:border-ink-400"
                    }`}
                    title={hasDetail ? "Has a definition — click to view" : "No glossary entry"}
                  >
                    {t}
                    {hasDetail && <span className="ml-1 text-goldstrong">•</span>}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
            <h3 className="mb-1 font-serif text-lg font-bold text-ink-900">
              College Board themes for this period
            </h3>
            <p className="mb-3 text-xs text-ink-500">
              The seven themes below organize APUSH. The ones emphasized here are
              highlighted.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {themes.map((t) => {
                const focus = p.focusThemes.includes(t.code);
                return (
                  <div
                    key={t.code}
                    className={`rounded-lg border p-3 ${
                      focus
                        ? "border-gold bg-gold/10"
                        : "border-ink-200 bg-surface opacity-70"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold text-parchment">
                        {t.code}
                      </span>
                      <span className="font-serif text-sm font-semibold text-ink-900">
                        {t.name}
                      </span>
                      {focus && <span className="text-[10px] text-goldstrong">★ focus</span>}
                    </div>
                    <p className="mt-1 text-xs text-ink-600">{t.blurb}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Selected term detail + featured figures */}
        <aside className="space-y-3">
          <div className="sticky top-16 rounded-xl border border-ink-200 bg-surface p-4 shadow-sm">
            {selected ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-serif text-base font-bold leading-tight text-ink-900">
                    {selected.keyTerm}
                  </h4>
                  <button
                    onClick={() => setSelected(null)}
                    aria-label="Close"
                    className="shrink-0 rounded p-1 text-xs text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                  >
                    ✕
                  </button>
                </div>
                {selected.definition ? (
                  <p className="mt-2 text-xs leading-relaxed text-ink-700">
                    {selected.definition}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-ink-500">
                    No detailed glossary entry for this term. Try the Flashcards
                    page for related terms and definitions.
                  </p>
                )}
                {selected.source && (
                  <p className="mt-3 text-[10px] uppercase tracking-wide text-ink-400">
                    Source: {selected.source}
                  </p>
                )}
              </>
            ) : (
              <p className="py-2 text-center text-xs text-ink-500">
                Click a key term to see its definition here.
              </p>
            )}
          </div>

          <h3 className="font-serif text-lg font-bold text-ink-900">Key figures</h3>
          {(FIGURES[p.num] || []).map((f) => (
            <FigureCard key={f.title} title={f.title} fallbackLabel={f.label} />
          ))}
          <p className="px-1 text-[11px] text-ink-400">
            Portraits and bios via Wikipedia. Always cross-check details against
            your textbook and the College Board CED.
          </p>
        </aside>
      </div>
    </div>
  );
}
