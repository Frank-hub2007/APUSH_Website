// src/lib/content/registry.js
// Central registry for the five admin-editable content types. Each entry knows
// how to list, normalize+save, and delete records, and carries a field schema
// the admin UI uses to render an editor form. Kept server-side (imports repo).
import { repo } from "@/lib/db";
import { PERIODS, STATUSES, FRQ_TYPES, FIELDS } from "@/lib/content/fields";

const slug = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

function need(v, msg) {
  if (v === undefined || v === null || v === "") throw new Error(msg);
  return v;
}

// ---- normalizers: validate + coerce a raw object into a clean record --------
function normalizeEvent(e) {
  const period = Number(e.period);
  if (!PERIODS.includes(period)) throw new Error("Period must be an integer 1-9.");
  const out = {
    id: (e.id && String(e.id)) || slug(e.title),
    period,
    year: Number(e.year),
    title: need(String(e.title || "").trim(), "Title is required."),
    lat: Number(e.lat),
    lng: Number(e.lng),
    city: e.city || "",
    description: e.description || "",
    apTheme: Array.isArray(e.apTheme) ? e.apTheme : [],
    significance: e.significance || "",
    keywords: Array.isArray(e.keywords) ? e.keywords : [],
    sources: e.sources || "",
    reviewStatus: STATUSES.includes(e.reviewStatus) ? e.reviewStatus : "seed",
  };
  if (!out.id) throw new Error("Could not derive an id — provide a title.");
  return out;
}

function normalizeFlashcard(c) {
  const period = Number(c.period);
  if (!PERIODS.includes(period)) throw new Error("Period must be an integer 1-9.");
  return {
    id: (c.id && String(c.id)) || `p${period}-${slug(c.front)}`,
    period,
    front: need(String(c.front || "").trim(), "Front (term) is required."),
    back: need(String(c.back || "").trim(), "Back (definition) is required."),
    source: c.source || null,
  };
}

function normalizeQuiz(q) {
  const period = Number(q.period);
  if (!PERIODS.includes(period)) throw new Error("Period must be an integer 1-9.");
  const options = Array.isArray(q.options) ? q.options.map((o) => String(o)).filter((o) => o !== "") : [];
  if (options.length < 2) throw new Error("Provide at least 2 options.");
  const answer = Number(q.answer);
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length)
    throw new Error("Answer index is invalid.");
  const optionExplanations = Array.isArray(q.optionExplanations)
    ? q.optionExplanations.map((s) => String(s))
    : null;
  const out = {
    period,
    stem: need(String(q.stem || "").trim(), "Question stem is required."),
    options,
    answer,
    explanation: q.explanation || "",
    optionExplanations,
    reviewStatus: STATUSES.includes(q.reviewStatus) ? q.reviewStatus : "seed",
  };
  if (q.id !== undefined && q.id !== null && q.id !== "") out.id = Number(q.id);
  return out;
}

function normalizeFrq(f) {
  const period = Number(f.period);
  if (!PERIODS.includes(period)) throw new Error("Period must be an integer 1-9.");
  if (!FRQ_TYPES.includes(f.type)) throw new Error("Type must be LEQ, DBQ, or SAQ.");
  return {
    id: (f.id && String(f.id)) || `p${period}-${slug(f.type)}-${slug(f.prompt).slice(0, 20)}`,
    period,
    type: f.type,
    prompt: need(String(f.prompt || "").trim(), "Prompt is required."),
    notes: f.notes || null,
    reviewStatus: STATUSES.includes(f.reviewStatus) ? f.reviewStatus : "seed",
  };
}

function normalizeTerm(t) {
  const period = Number(t.period);
  if (!PERIODS.includes(period)) throw new Error("Period must be an integer 1-9.");
  return {
    id: (t.id && String(t.id)) || `p${period}-${slug(t.term)}`,
    period,
    term: need(String(t.term || "").trim(), "Term is required."),
    definition: need(String(t.definition || "").trim(), "Definition is required."),
    source: t.source || null,
  };
}

// ---- registry --------------------------------------------------------------
export const CONTENT = {
  events: {
    label: "Events (atlas)",
    list: async () => repo.allEvents(),
    save: async (e) => {
      const clean = normalizeEvent(e);
      await repo.upsertEvent(clean);
      return repo.eventById(clean.id);
    },
    remove: async (id) => repo.deleteEvent(id),
    idOf: (r) => r.id,
    fields: FIELDS.events,
  },
  flashcards: {
    label: "Flashcards",
    list: async () => repo.allFlashcards(),
    save: async (c) => {
      const clean = normalizeFlashcard(c);
      await repo.upsertFlashcard(clean);
      return clean;
    },
    remove: async (id) => repo.deleteFlashcard(id),
    idOf: (r) => r.id,
    fields: FIELDS.flashcards,
  },
  quizzes: {
    label: "MCQ quizzes",
    list: async () => repo.allQuizzes(),
    save: async (q) => {
      const clean = normalizeQuiz(q);
      const id = await repo.upsertQuiz(clean);
      const all = await repo.allQuizzes();
      return all.find((x) => x.id === id);
    },
    remove: async (id) => repo.deleteQuiz(id),
    idOf: (r) => r.id,
    fields: FIELDS.quizzes,
  },
  frq: {
    label: "LEQ / DBQ / SAQ",
    list: async () => repo.allFrq(),
    save: async (f) => {
      const clean = normalizeFrq(f);
      await repo.upsertFrq(clean);
      return clean;
    },
    remove: async (id) => repo.deleteFrq(id),
    idOf: (r) => r.id,
    fields: FIELDS.frq,
  },
  terms: {
    label: "Key terms",
    list: async () => repo.allTerms(),
    save: async (t) => {
      const clean = normalizeTerm(t);
      await repo.upsertTerm(clean);
      return clean;
    },
    remove: async (id) => repo.deleteTerm(id),
    idOf: (r) => r.id,
    fields: FIELDS.terms,
  },
};

export const CONTENT_TYPES = Object.keys(CONTENT);
