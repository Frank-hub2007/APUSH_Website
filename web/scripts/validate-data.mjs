#!/usr/bin/env node
// validate-data.mjs
// Checks every event record against the Content & Data Audit Guide schema and
// validates the other datasets. Exits non-zero on any error so it can gate CI.
//
//   npm run validate:data
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA = join(__dirname, "..", "src", "data");

function load(name) {
  return JSON.parse(readFileSync(join(DATA, name), "utf-8"));
}

const events = load("events.json");
const periods = load("periods.json");
const flashcards = load("flashcards.json");
const frq = load("frq.json");
const quizzes = load("quizzes.json");
const invites = load("inviteList.json");

const VALID_THEMES = periods.themes.map((t) => t.code);
const VALID_STATUSES = ["seed", "checked", "reviewed", "final"];
// Two-role model. Legacy contributor/reader/guest still validate (seed maps
// them to visitor) but warn so the JSON source converges on admin/visitor.
const VALID_ROLES = ["admin", "visitor", "guest", "contributor", "reader"];
const LEGACY_ROLES = new Set(["contributor", "reader", "guest"]);
const PERIOD_YEARS = {
  1: [1491, 1607], 2: [1607, 1754], 3: [1754, 1800], 4: [1800, 1848],
  5: [1844, 1877], 6: [1865, 1898], 7: [1890, 1945], 8: [1945, 1980], 9: [1980, 2030],
};

let errors = 0;
let warnings = 0;
const err = (m) => { errors++; console.error("  ✗ " + m); };
const warn = (m) => { warnings++; console.warn("  ⚠ " + m); };

// ---- events.json ----
console.log(`\nevents.json — ${events.length} records`);
const seenIds = new Set();
const REQUIRED = ["id", "period", "year", "title", "lat", "lng", "city", "description", "apTheme", "significance", "sources", "reviewStatus"];

events.forEach((e, i) => {
  const where = `events[${i}] (id="${e.id ?? "?"}")`;
  for (const f of REQUIRED) {
    if (e[f] === undefined || e[f] === null || e[f] === "") err(`${where}: missing/empty required field "${f}"`);
  }
  if (typeof e.id !== "string" || /\s/.test(e.id)) err(`${where}: id must be a slug with no spaces`);
  if (seenIds.has(e.id)) err(`${where}: duplicate id "${e.id}"`);
  seenIds.add(e.id);
  if (!Number.isInteger(e.period) || e.period < 1 || e.period > 9) err(`${where}: period must be an integer 1-9, got ${e.period}`);
  if (typeof e.year !== "number") err(`${where}: year must be a number, got ${e.year}`);
  if (typeof e.lat !== "number" || e.lat < -90 || e.lat > 90) err(`${where}: lat out of range [-90,90]: ${e.lat}`);
  if (typeof e.lng !== "number" || e.lng < -180 || e.lng > 180) err(`${where}: lng out of range [-180,180]: ${e.lng}`);
  if (!Array.isArray(e.apTheme) || e.apTheme.length === 0) err(`${where}: apTheme must be a non-empty array`);
  else {
    const bad = e.apTheme.filter((t) => !VALID_THEMES.includes(t));
    if (bad.length) err(`${where}: invalid apTheme code(s): ${bad.join(", ")}`);
  }
  if (!VALID_STATUSES.includes(e.reviewStatus)) err(`${where}: invalid reviewStatus "${e.reviewStatus}"`);
  // soft checks (warnings, not errors)
  if (typeof e.description === "string" && e.description.split(/[.!?]+/).filter(Boolean).length < 2)
    warn(`${where}: description is short (guide asks 2-3 sentences)`);
  if (Number.isInteger(e.period) && typeof e.year === "number") {
    const [lo, hi] = PERIOD_YEARS[e.period] || [-Infinity, Infinity];
    if (e.year < lo - 5 || e.year > hi + 5)
      warn(`${where}: year ${e.year} is outside Period ${e.period} nominal range (${lo}-${hi})`);
  }
});

// ---- flashcards.json ----
console.log(`\nflashcards.json — ${flashcards.length} cards`);
const seenCardIds = new Set();
flashcards.forEach((c, i) => {
  const where = `flashcards[${i}]`;
  for (const f of ["id", "period", "front", "back"]) {
    if (!c[f]) err(`${where}: missing/empty "${f}"`);
  }
  if (seenCardIds.has(c.id)) err(`${where}: duplicate id "${c.id}"`);
  seenCardIds.add(c.id);
  if (!Number.isInteger(c.period) || c.period < 1 || c.period > 9) err(`${where}: bad period ${c.period}`);
});

// ---- frq.json ----
console.log(`\nfrq.json — ${frq.length} prompts`);
frq.forEach((f, i) => {
  const where = `frq[${i}]`;
  for (const fld of ["id", "period", "type", "prompt", "reviewStatus"]) {
    if (!f[fld]) err(`${where}: missing/empty "${fld}"`);
  }
  if (!["LEQ", "DBQ", "SAQ"].includes(f.type)) err(`${where}: bad type "${f.type}"`);
  if (!Number.isInteger(f.period) || f.period < 1 || f.period > 9) err(`${where}: bad period ${f.period}`);
  if (!VALID_STATUSES.includes(f.reviewStatus)) err(`${where}: bad reviewStatus "${f.reviewStatus}"`);
});

// ---- quizzes.json ----
console.log(`\nquizzes.json — ${quizzes.length} MCQs`);
quizzes.forEach((q, i) => {
  const where = `quizzes[${i}]`;
  for (const fld of ["period", "stem", "options", "answer", "explanation"]) {
    if (q[fld] === undefined || q[fld] === "") err(`${where}: missing/empty "${fld}"`);
  }
  if (!Number.isInteger(q.period) || q.period < 1 || q.period > 9) err(`${where}: bad period ${q.period}`);
  if (!Array.isArray(q.options) || q.options.length < 2) err(`${where}: need >=2 options`);
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options?.length || 0))
    err(`${where}: answer index invalid (${q.answer})`);
  // Per-option rationale (optional). When present, one explanation per option.
  if (q.optionExplanations !== undefined && q.optionExplanations !== null) {
    if (!Array.isArray(q.optionExplanations))
      err(`${where}: optionExplanations must be an array`);
    else if (q.optionExplanations.length !== q.options.length)
      err(`${where}: optionExplanations length (${q.optionExplanations.length}) must match options (${q.options.length})`);
    else {
      const short = q.optionExplanations.filter((s) => typeof s !== "string" || !s.trim());
      if (short.length) err(`${where}: every optionExplanations entry must be a non-empty string`);
    }
  } else {
    warn(`${where}: no optionExplanations — per-option "why right / why wrong" rationale recommended`);
  }
});

// ---- inviteList.json ----
console.log(`\ninviteList.json — ${invites.length} invites`);
const seenEmails = new Set();
invites.forEach((u, i) => {
  const where = `invites[${i}]`;
  if (!u.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u.email)) err(`${where}: invalid email "${u.email}"`);
  if (seenEmails.has(u.email.toLowerCase())) err(`${where}: duplicate email "${u.email}"`);
  seenEmails.add(u.email.toLowerCase());
  if (!VALID_ROLES.includes(u.role)) err(`${where}: bad role "${u.role}"`);
  if (LEGACY_ROLES.has(u.role)) warn(`${where}: legacy role "${u.role}" maps to "guest" on seed`);
  if (typeof u.active !== "boolean") err(`${where}: active must be boolean`);
});

// ---- summary ----
console.log(
  `\n${"=".repeat(50)}\n` +
  `events=${events.length} cards=${flashcards.length} frq=${frq.length} mcq=${quizzes.length} invites=${invites.length}\n` +
  `${errors} error(s), ${warnings} warning(s)`
);
if (errors > 0) {
  console.error("DATA VALIDATION FAILED ❌");
  process.exit(1);
}
console.log("data validation passed ✅");
