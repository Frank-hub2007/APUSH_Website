"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import periodsData from "@/data/periods.json";
import { apiGet } from "@/lib/api";

const periods = periodsData.periods;

export default function FlashcardsPage() {
  const [flashcards, setFlashcards] = useState(null);
  const [period, setPeriod] = useState(1);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    apiGet("/api/content/flashcards")
      .then((d) => setFlashcards(d.items || []))
      .catch(() => setFlashcards([]));
  }, []);

  const deck = useMemo(
    () => (flashcards ? flashcards.filter((c) => c.period === period) : []),
    [flashcards, period]
  );

  const card = deck[index];

  const next = useCallback(() => {
    setFlipped(false);
    setIndex((i) => (i + 1) % Math.max(deck.length, 1));
  }, [deck.length]);

  const prev = useCallback(() => {
    setFlipped(false);
    setIndex((i) => (i - 1 + deck.length) % Math.max(deck.length, 1));
  }, [deck.length]);

  const flip = useCallback(() => setFlipped((f) => !f), []);

  // Reset index when switching decks.
  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [period]);

  // Keyboard: Space/Enter flips, arrows navigate (ignore when typing).
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        flip();
      } else if (e.key === "ArrowRight") {
        next();
      } else if (e.key === "ArrowLeft") {
        prev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flip, next, prev]);

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Flashcards</h1>
        <p className="text-sm text-ink-500">
          Every important term, by period. Click the card (or press{" "}
          <kbd className="rounded border border-ink-300 bg-ink-50 px-1.5 py-0.5 text-[10px]">
            Space
          </kbd>
          ) to flip it; use{" "}
          <kbd className="rounded border border-ink-300 bg-ink-50 px-1.5 py-0.5 text-[10px]">
            ←
          </kbd>{" "}
          <kbd className="rounded border border-ink-300 bg-ink-50 px-1.5 py-0.5 text-[10px]">
            →
          </kbd>{" "}
          to move between cards.
        </p>
      </header>

      {/* Period selector */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {periods.map((p) => {
          const count = (flashcards || []).filter((c) => c.period === p.num).length;
          const on = p.num === period;
          return (
            <button
              key={p.num}
              onClick={() => setPeriod(p.num)}
              className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                on
                  ? "border-transparent text-white"
                  : "border-ink-200 bg-surface text-ink-600 hover:border-ink-400"
              }`}
              style={on ? { backgroundColor: p.color } : undefined}
            >
              Period {p.num} <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Card */}
      {card ? (
        <div className="mx-auto max-w-2xl">
          <div className="mb-2 flex items-center justify-between text-xs text-ink-500">
            <span>
              Card {index + 1} of {deck.length}
            </span>
            <span>{flipped ? "Definition" : "Term"}</span>
          </div>

          <div className="flip-scene h-72 select-none">
            <button
              onClick={flip}
              className={`flip-card block h-full w-full text-left ${
                flipped ? "is-flipped" : ""
              }`}
              aria-label="Flip card"
            >
              {/* Front */}
              <div className="flip-face flex h-full w-full flex-col items-center justify-center rounded-2xl border border-ink-200 bg-surface p-8 text-center shadow-md">
                <span className="mb-2 text-[10px] font-bold uppercase tracking-widest text-goldstrong">
                  Term
                </span>
                <span className="font-serif text-3xl font-bold text-ink-900">
                  {card.front}
                </span>
                <span className="mt-6 text-xs text-ink-400">
                  click or press Space to flip
                </span>
              </div>
              {/* Back */}
              <div className="flip-face flip-back flex h-full w-full flex-col items-center justify-center rounded-2xl border border-navy bg-navy p-8 text-center text-parchment shadow-md">
                <span className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gold">
                  Definition
                </span>
                <span className="max-w-xl text-base leading-relaxed">{card.back}</span>
              </div>
            </button>
          </div>

          {/* Controls */}
          <div className="mt-4 flex items-center justify-between">
            <button
              onClick={prev}
              className="rounded-md border border-ink-200 bg-surface px-4 py-2 text-sm font-medium hover:border-ink-400"
            >
              ← Previous
            </button>
            <button
              onClick={flip}
              className="rounded-md bg-gold px-5 py-2 text-sm font-semibold text-navy hover:bg-gold/90"
            >
              Flip
            </button>
            <button
              onClick={next}
              className="rounded-md border border-ink-200 bg-surface px-4 py-2 text-sm font-medium hover:border-ink-400"
            >
              Next →
            </button>
          </div>
        </div>
      ) : (
        <p className="text-center text-ink-500">No cards for this period yet.</p>
      )}
    </div>
  );
}
