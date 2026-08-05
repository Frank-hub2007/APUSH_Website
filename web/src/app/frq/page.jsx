"use client";

import { useEffect, useMemo, useState } from "react";
import periodsData from "@/data/periods.json";
import { apiGet } from "@/lib/api";

const periods = periodsData.periods;

const TYPES = [
  { key: "all", label: "All" },
  { key: "LEQ", label: "LEQ" },
  { key: "DBQ", label: "DBQ" },
  { key: "SAQ", label: "SAQ" },
];

const GUIDES = {
  LEQ: {
    name: "Long Essay Question (LEQ)",
    time: "35 min · 6 pts",
    points: [
      "Write a defensible thesis that establishes a line of reasoning.",
      "Use specific, relevant historical evidence (multiple examples).",
      "Demonstrate historical reasoning: causation, comparison, or continuity & change.",
      "Complexity: weave nuance, counter-evidence, or multiple reasoning skills throughout.",
    ],
  },
  DBQ: {
    name: "Document-Based Question (DBQ)",
    time: "60 min · 7 pts",
    points: [
      "Craft a thesis using the documents AND outside knowledge.",
      "Use all/seven documents to support the argument (evidence from docs).",
      "Sourcing (HIPP): for at least 3 docs, explain Historical context, Intended audience, Purpose, or Point of view.",
      "Bring outside evidence beyond the documents.",
      "Complexity: synthesize across docs, nuance, or corroborating/contradicting evidence.",
    ],
  },
  SAQ: {
    name: "Short-Answer Question (SAQ)",
    time: "~12 min each · 3 pts",
    points: [
      "Three parts (a, b, c); answer each in 1–3 sentences.",
      "Be specific: name people, events, dates, laws-don't be vague.",
      "For the 'explain' prompts, link cause to effect explicitly.",
      "No thesis needed; precision and accuracy matter most.",
    ],
  },
};

export default function FrqPage() {
  const [frq, setFrq] = useState(null);
  const [type, setType] = useState("all");
  const [period, setPeriod] = useState("all");

  useEffect(() => {
    apiGet("/api/content/frq")
      .then((d) => setFrq(d.items || []))
      .catch(() => setFrq([]));
  }, []);

  const filtered = useMemo(
    () =>
      (frq || []).filter(
        (f) =>
          (type === "all" || f.type === type) &&
          (period === "all" || Number(f.period) === Number(period))
      ),
    [frq, type, period]
  );

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">
          LEQ · DBQ · SAQ Practice
        </h1>
        <p className="text-sm text-ink-500">
          Free-response prompts in the style of past College Board exams, plus
          rubric guidance. Verify each against the current CED and released exams
          before timed practice.
        </p>
      </header>

      {/* Guides */}
      <div className="grid gap-3 md:grid-cols-3">
        {["LEQ", "DBQ", "SAQ"].map((k) => {
          const g = GUIDES[k];
          return (
            <div key={k} className="rounded-xl border border-ink-200 bg-surface p-4 shadow-sm">
              <div className="flex items-baseline justify-between">
                <h3 className="font-serif text-base font-bold text-ink-900">{g.name}</h3>
                <span className="text-[11px] text-ink-400">{g.time}</span>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-ink-700">
                {g.points.map((pt, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span className="text-goldstrong">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-ink-200 bg-surface p-3">
        <span className="text-xs font-semibold uppercase text-ink-500">Type:</span>
        {TYPES.map((t) => (
          <button
            key={t.key}
            onClick={() => setType(t.key)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
              type === t.key
                ? "border-navy bg-navy text-parchment"
                : "border-ink-200 text-ink-600 hover:border-ink-400"
            }`}
          >
            {t.label}
          </button>
        ))}
        <span className="ml-3 text-xs font-semibold uppercase text-ink-500">Period:</span>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-md border border-ink-200 bg-surface px-2 py-1 text-xs"
        >
          <option value="all">All periods</option>
          {periods.map((p) => (
            <option key={p.num} value={p.num}>
              P{p.num} · {p.years}
            </option>
          ))}
        </select>
        <span className="ml-auto text-xs text-ink-400">{filtered.length} prompts</span>
      </div>

      {/* Prompts */}
      <div className="space-y-3">
        {filtered.map((f) => (
          <details
            key={f.id}
            className="group rounded-xl border border-ink-200 bg-surface p-4 shadow-sm"
          >
            <summary className="flex cursor-pointer items-start gap-3">
              <span
                className={`mt-0.5 shrink-0 rounded px-2 py-0.5 text-[10px] font-bold ${
                  f.type === "LEQ"
                    ? "bg-navy text-parchment"
                    : f.type === "DBQ"
                    ? "bg-garnet text-parchment"
                    : "bg-gold text-navy"
                }`}
              >
                {f.type}
              </span>
              <span className="text-sm font-medium text-ink-800 group-open:text-ink-900">
                <span className="mr-2 text-xs text-ink-400">P{f.period}</span>
                {f.prompt}
              </span>
            </summary>
            <div className="mt-3 pl-10 text-xs text-ink-600">
              {f.notes && (
                <p>
                  <span className="font-semibold text-ink-700">Suggested docs/stimuli:</span>{" "}
                  {f.notes}
                </p>
              )}
              <p>
                <span className="font-semibold text-ink-700">Approach:</span>{" "}
                Build a clear thesis, use specific historical evidence, and apply
                the {GUIDES[f.type]?.name.split("(")[0].trim()} reasoning steps above.
              </p>
              <p className="mt-1 text-ink-400">
                Status: {f.reviewStatus} · prompt written in the style of College
                Board APUSH free-response questions.
              </p>
            </div>
          </details>
        ))}
        {filtered.length === 0 && (
          <p className="rounded-lg border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
            No prompts for these filters yet.
          </p>
        )}
      </div>
    </div>
  );
}
