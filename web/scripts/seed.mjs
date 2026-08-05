#!/usr/bin/env node
// seed.mjs
// Populates the SQLite database from the JSON source-of-truth in src/data/.
//
//   npm run seed
//
// Content tables (events/flashcards/quizzes/frq/terms) are reset and reloaded
// from JSON each run — JSON remains the bulk-edit source (see build_data.py).
// The users table is upserted only: existing passwords/statuses are preserved
// so re-seeding after a content edit never locks anyone out.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import bcrypt from "bcryptjs";
import { getDb, repo } from "../src/lib/db/index.js";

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
  terms = []; // terms.json is optional until Phase 5 enrichment
}

const bootstrapUsername = (process.env.BOOTSTRAP_ADMIN_USERNAME || "admin").trim();
// Default demo password per the auth spec. MUST be changed before real deploy.
const bootstrapPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD || "ChangeMeBeforeDeploy";

// ---- content: wipe + reload ----------------------------------------------
const wipe = (t) => getDb().prepare(`DELETE FROM ${t}`).run();
const tx = (fn) => { const t = getDb().transaction(fn); t(); };

tx(() => {
  wipe("events");
  for (const e of events) repo.upsertEvent(e);

  wipe("flashcards");
  for (const c of flashcards) {
    // backfill ids for any legacy card missing one
    const id = c.id || `p${c.period}-${slug(c.front)}`;
    repo.upsertFlashcard({ ...c, id });
  }

  wipe("quizzes");
  for (const q of quizzes) repo.upsertQuiz(q); // new rows get auto-increment ids

  wipe("frq");
  for (const f of frq) repo.upsertFrq(f);

  if (terms.length) {
    wipe("terms");
    for (const tm of terms) repo.upsertTerm(tm);
  }
});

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

tx(() => {
  for (const u of inviteList) {
    const email = u.email ? String(u.email).toLowerCase().trim() : null;
    const username = u.username ? String(u.username).trim() : null;
    const role = ROLE_MAP[u.role] || "visitor";
    const existing = (email && repo.userByEmail(email)) || (username && repo.userByUsername(username));
    if (!existing) {
      repo.createUser({ email, username, role, status: u.active === false ? "disabled" : "pending" });
    } else {
      // Don't clobber an already-registered user; just align the role if it's a
      // legacy value (and never silently demote an admin).
      if (!["admin", "visitor"].includes(existing.role)) repo.setUserRole(existing.id, role);
    }
  }
});

// ---- bootstrap (default) admin -------------------------------------------
// The spec's default admin: username 'admin' / password 'ChangeMeBeforeDeploy'
// (overridable via env). Always seeded and active so the site is usable on a
// fresh install.
tx(() => {
  const hash = bcrypt.hashSync(bootstrapPassword, 10);
  let admin = repo.userByUsername(bootstrapUsername);
  if (!admin) {
    admin = repo.createUser({
      email: null,
      username: bootstrapUsername,
      role: "admin",
      status: "active",
      passwordHash: hash,
    });
  } else {
    if (admin.role !== "admin") repo.setUserRole(admin.id, "admin");
    repo.setUserPassword(admin.id, hash); // also flips status -> active
  }

  // Dev convenience: also set the bootstrap password on the legacy email-based
  // admin (teacher@apush.edu) if it exists, so either credential works locally.
  const teacher = repo.userByEmail("teacher@apush.edu");
  if (teacher && teacher.role === "admin") {
    repo.setUserPassword(teacher.id, hash);
  }
});

// ---- summary --------------------------------------------------------------
const count = (t) => getDb().prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
console.log(
  `\nseed complete ✅\n` +
    `  events=${count("events")} flashcards=${count("flashcards")} quizzes=${count("quizzes")} ` +
    `frq=${count("frq")} terms=${count("terms")} users=${count("users")}\n` +
    `  default admin: username "${bootstrapUsername}" / password "${bootstrapPassword}"\n` +
    `  (demo only — change BOOTSTRAP_ADMIN_PASSWORD before deploy)`
);


function slug(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
