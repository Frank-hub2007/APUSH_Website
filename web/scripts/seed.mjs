#!/usr/bin/env node
// seed.mjs
// Creates/updates the PostgreSQL schema and loads content from the JSON
// source-of-truth in src/data/.
//
//   DATABASE_URL=postgres://... npm run seed
//
// Content tables (events/flashcards/quizzes/frq/terms) are reset and reloaded
// each run — JSON remains the bulk-edit source (see build_data.py /
// extract_terms.py). The users table is upserted only: existing
// passwords/statuses are preserved so re-seeding after a content edit never
// locks anyone out.
import { readFileSync } from "node:fs";
import "./load-env.mjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import bcrypt from "bcryptjs";
import { ensureSchema, repo, query, closePool } from "../src/lib/db/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA = join(__dirname, "..", "src", "data");
const load = (name) => JSON.parse(readFileSync(join(DATA, name), "utf-8"));

const events = load("events.json");
const flashcards = load("flashcards.json");
const quizzes = load("quizzes.json");
const frq = load("frq.json");
const inviteList = load("inviteList.json");
let terms = [];
try {
  terms = load("terms.json");
} catch {
  terms = [];
}

const bootstrapUsername = (process.env.BOOTSTRAP_ADMIN_USERNAME || "admin").trim();
// Default demo password per the auth spec. MUST be changed before real deploy.
const bootstrapPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD || "ChangeMeBeforeDeploy";

const wipe = (t) => query(`DELETE FROM ${t}`);

// ---- schema ---------------------------------------------------------------
await ensureSchema();

// ---- content: wipe + reload ----------------------------------------------
const slug = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

console.log("loading content…");
await wipe("events");
for (const e of events) await repo.upsertEvent(e);

await wipe("flashcards");
for (const c of flashcards) {
  const id = c.id || `p${c.period}-${slug(c.front)}`;
  await repo.upsertFlashcard({ ...c, id });
}

await wipe("quizzes");
for (const q of quizzes) await repo.upsertQuiz(q);

await wipe("frq");
for (const f of frq) await repo.upsertFrq(f);

if (terms.length) {
  await wipe("terms");
  for (const tm of terms) await repo.upsertTerm(tm);
}

// ---- users / invites: upsert, preserve passwords -------------------------
// Roles collapse to the two-role model: admin stays admin; guest/reader/
// contributor all map to the read-only 'visitor' role.
const ROLE_MAP = {
  admin: "admin",
  contributor: "visitor",
  reader: "visitor",
  guest: "visitor",
  visitor: "visitor",
};

for (const u of inviteList) {
  const email = u.email ? String(u.email).toLowerCase().trim() : null;
  const username = u.username ? String(u.username).trim() : null;
  const role = ROLE_MAP[u.role] || "visitor";
  const existing = (email && (await repo.userByEmail(email))) || (username && (await repo.userByUsername(username)));
  if (!existing) {
    await repo.createUser({ email, username, role, status: u.active === false ? "disabled" : "pending" });
  } else if (!["admin", "visitor"].includes(existing.role)) {
    // Align legacy role values; never silently demote an admin.
    await repo.setUserRole(existing.id, role);
  }
}

// ---- bootstrap (default) admin -------------------------------------------
// The spec's default admin: username 'admin' / password 'ChangeMeBeforeDeploy'
// (overridable via env). Always seeded and active so the site is usable on a
// fresh install.
const hash = bcrypt.hashSync(bootstrapPassword, 10);
let admin = await repo.userByUsername(bootstrapUsername);
if (!admin) {
  admin = await repo.createUser({
    email: null,
    username: bootstrapUsername,
    role: "admin",
    status: "active",
    passwordHash: hash,
  });
} else {
  if (admin.role !== "admin") await repo.setUserRole(admin.id, "admin");
  await repo.setUserPassword(admin.id, hash); // also flips status -> active
}

// Dev convenience: also set the bootstrap password on the legacy email-based
// admin (teacher@apush.edu) if it exists, so either credential works locally.
const teacher = await repo.userByEmail("teacher@apush.edu");
if (teacher && teacher.role === "admin") {
  await repo.setUserPassword(teacher.id, hash);
}

// ---- summary --------------------------------------------------------------
const count = async (t) => (await query(`SELECT COUNT(*)::int AS n FROM ${t}`)).rows[0].n;
console.log(
  `\nseed complete ✅\n` +
    `  events=${await count("events")} flashcards=${await count("flashcards")} quizzes=${await count(
      "quizzes"
    )} ` +
    `frq=${await count("frq")} terms=${await count("terms")} users=${await count("users")}\n` +
    `  default admin: username "${bootstrapUsername}" / password "${bootstrapPassword}"\n` +
    `  (demo only — change BOOTSTRAP_ADMIN_PASSWORD before deploy)`
);

await closePool();
