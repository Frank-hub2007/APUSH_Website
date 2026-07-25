"use client";

import { useEffect, useMemo, useState } from "react";
import periodsData from "@/data/periods.json";
import { apiGet } from "@/lib/api";

const periods = periodsData.periods;

export default function QuizPage() {
  const [quizzes, setQuizzes] = useState(null);
  const [period, setPeriod] = useState(null); // null = picker
  const [answers, setAnswers] = useState({}); // index -> chosen option index
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    apiGet("/api/content/quizzes")
      .then((d) => setQuizzes(d.items || []))
      .catch(() => setQuizzes([]));
  }, []);

  const deck = useMemo(
    () => (period && quizzes ? quizzes.filter((q) => Number(q.period) === Number(period)) : []),
    [quizzes, period]
  );

  const start = (p) => {
    setPeriod(p);
    setAnswers({});
    setSubmitted(false);
  };

  const correctCount = submitted
    ? deck.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0)
    : 0;

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Quizzes</h1>
        <p className="text-sm text-ink-500">
          Multiple-choice practice in the AP style, organized by period. The full
          target set per period is 30 MCQ, 3 LEQ, 2 DBQ, and 3 SAQ; the MCQs here
          are an accurate starter set-extend them in{" "}
          <code className="rounded bg-ink-100 px-1">src/data/quizzes.json</code>.
        </p>
      </header>

      {!period && quizzes === null && (
        <div className="grid h-40 place-items-center text-sm text-ink-400">Loading quizzes…</div>
      )}

      {!period && quizzes !== null && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {periods.map((p) => {
            const count = (quizzes || []).filter((q) => Number(q.period) === p.num).length;
            return (
              <button
                key={p.num}
                onClick={() => start(p.num)}
                className="rounded-xl border border-ink-200 bg-surface p-4 text-left shadow-sm transition-colors hover:border-ink-400"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-full px-2 py-0.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    Period {p.num}
                  </span>
                  <span className="text-xs text-ink-400">{count} MCQ</span>
                </div>
                <h3 className="mt-2 font-serif text-sm font-bold text-ink-900">
                  {p.name}
                </h3>
                <p className="text-xs text-ink-500">{p.years}</p>
              </button>
            );
          })}
        </div>
      )}

      {period && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setPeriod(null)}
              className="text-xs text-ink-500 underline-offset-2 hover:underline"
            >
              ← All periods
            </button>
            {submitted && (
              <span className="rounded-full bg-ink-900 px-3 py-1 text-sm font-semibold text-parchment">
                Score: {correctCount}/{deck.length} (
                {Math.round((correctCount / Math.max(deck.length, 1)) * 100)}%)
              </span>
            )}
          </div>

          {deck.length === 0 && (
            <p className="rounded-lg border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
              No MCQs seeded for this period yet.
            </p>
          )}

          {deck.map((q, i) => {
            const chosen = answers[i];
            return (
              <div
                key={i}
                className="rounded-xl border border-ink-200 bg-surface p-4 shadow-sm"
              >
                <p className="mb-3 text-sm font-medium text-ink-900">
                  <span className="mr-2 text-ink-400">{i + 1}.</span>
                  {q.stem}
                </p>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const isChosen = chosen === oi;
                    const isCorrect = q.answer === oi;
                    let cls =
                      "border-ink-200 bg-surface hover:border-ink-400 text-ink-700";
                    if (submitted) {
                      if (isCorrect)
                        cls = "border-emerald-500 bg-emerald-50 text-emerald-900";
                      else if (isChosen)
                        cls = "border-garnet bg-garnet/5 text-garnet";
                      else cls = "border-ink-200 bg-surface text-ink-400";
                    } else if (isChosen) {
                      cls = "border-navy bg-navy/5 text-ink-900";
                    }
                    return (
                      <button
                        key={oi}
                        disabled={submitted}
                        onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                        className={`flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm ${cls}`}
                      >
                        <span className="font-semibold">
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {submitted &&
                  (q.optionExplanations &&
                  q.optionExplanations.length === q.options.length ? (
                    <div className="mt-2 space-y-1.5">
                      {q.optionExplanations.map((exp, oi) => (
                        <p
                          key={oi}
                          className={`rounded-md p-2 text-xs ${
                            oi === q.answer
                              ? "bg-emerald-50 text-emerald-900"
                              : "bg-garnet/5 text-garnet"
                          }`}
                        >
                          <span className="font-semibold">
                            {String.fromCharCode(65 + oi)}.{" "}
                            {oi === q.answer ? "Correct — " : "Not right — "}
                          </span>
                          {exp}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 rounded-md bg-ink-50 p-2 text-xs text-ink-700">
                      <span className="font-semibold">Explanation: </span>
                      {q.explanation}
                    </p>
                  ))}
              </div>
            );
          })}

          {deck.length > 0 && (
            <div className="flex gap-2">
              {!submitted ? (
                <button
                  onClick={() => setSubmitted(true)}
                  disabled={Object.keys(answers).length < deck.length}
                  className="rounded-md bg-navy px-5 py-2 text-sm font-semibold text-parchment disabled:opacity-40"
                >
                  Submit answers
                </button>
              ) : (
                <button
                  onClick={() => start(period)}
                  className="rounded-md bg-gold px-5 py-2 text-sm font-semibold text-navy"
                >
                  Retake quiz
                </button>
              )}
              {!submitted &&
                Object.keys(answers).length < deck.length && (
                  <span className="self-center text-xs text-ink-400">
                    Answer all {deck.length} to submit.
                  </span>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
