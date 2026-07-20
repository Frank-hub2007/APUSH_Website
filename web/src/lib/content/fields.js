// src/lib/content/fields.js
// Pure (import-free) field schema for the admin content editor. Shared by the
// server registry and the client form so there's one definition. Keys mirror
// the JSON record shape.
export const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const STATUSES = ["seed", "checked", "reviewed", "final"];
export const FRQ_TYPES = ["LEQ", "DBQ", "SAQ"];

export const FIELDS = {
  events: [
    { key: "id", label: "ID (slug)", type: "text", hint: "auto-derived from title" },
    { key: "period", label: "Period", type: "select", options: PERIODS },
    { key: "year", label: "Year", type: "number" },
    { key: "title", label: "Title", type: "text" },
    { key: "lat", label: "Latitude", type: "number" },
    { key: "lng", label: "Longitude", type: "number" },
    { key: "city", label: "Place label", type: "text" },
    { key: "description", label: "What happened", type: "textarea" },
    { key: "apTheme", label: "AP themes", type: "themes" },
    { key: "significance", label: "Why it matters", type: "textarea" },
    { key: "keywords", label: "Keywords", type: "tags" },
    { key: "sources", label: "Sources", type: "text" },
    { key: "reviewStatus", label: "Review status", type: "select", options: STATUSES },
  ],
  flashcards: [
    { key: "id", label: "ID (slug)", type: "text", hint: "auto-derived from term" },
    { key: "period", label: "Period", type: "select", options: PERIODS },
    { key: "front", label: "Term (front)", type: "text" },
    { key: "back", label: "Definition (back)", type: "textarea" },
    { key: "source", label: "Source", type: "text" },
  ],
  quizzes: [
    { key: "period", label: "Period", type: "select", options: PERIODS },
    { key: "stem", label: "Question stem", type: "textarea" },
    { key: "options", label: "Options (one per line)", type: "lines" },
    { key: "answer", label: "Correct option #", type: "number", hint: "0 = A, 1 = B, …" },
    { key: "explanation", label: "Explanation", type: "textarea" },
    { key: "optionExplanations", label: "Per-option rationale (one per line)", type: "lines" },
    { key: "reviewStatus", label: "Review status", type: "select", options: STATUSES },
  ],
  frq: [
    { key: "id", label: "ID (slug)", type: "text" },
    { key: "period", label: "Period", type: "select", options: PERIODS },
    { key: "type", label: "Type", type: "select", options: FRQ_TYPES },
    { key: "prompt", label: "Prompt", type: "textarea" },
    { key: "notes", label: "Suggested docs/stimuli", type: "textarea" },
    { key: "reviewStatus", label: "Review status", type: "select", options: STATUSES },
  ],
  terms: [
    { key: "id", label: "ID (slug)", type: "text" },
    { key: "period", label: "Period", type: "select", options: PERIODS },
    { key: "term", label: "Term", type: "text" },
    { key: "definition", label: "Definition", type: "textarea" },
    { key: "source", label: "Source", type: "text" },
  ],
};

// Map a stored record back to form values (arrays -> editable text).
export function recordToForm(type, rec) {
  const form = {};
  for (const f of FIELDS[type]) {
    let v = rec?.[f.key];
    if (f.type === "lines") v = Array.isArray(v) ? v.join("\n") : v ?? "";
    else if (f.type === "tags") v = Array.isArray(v) ? v.join(", ") : v ?? "";
    else if (f.type === "themes") v = Array.isArray(v) ? v : [];
    else if (v === undefined || v === null) v = "";
    form[f.key] = v;
  }
  return form;
}

// Map form values back to a clean record for the API.
export function formToRecord(type, form) {
  const rec = {};
  for (const f of FIELDS[type]) {
    let v = form[f.key];
    if (f.type === "lines") v = String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
    else if (f.type === "tags") v = String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    else if (f.type === "number") v = v === "" || v === null ? undefined : Number(v);
    else if (typeof v === "string") v = v.trim();
    if (v !== undefined) rec[f.key] = v;
  }
  return rec;
}
