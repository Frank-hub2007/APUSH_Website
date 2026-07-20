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

const bootstrapEmail = (process.env.BOOTSTRAP_ADMIN_EMAIL || "teacher@apush.edu").toLowerCase().trim();
const bootstrapPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD || "";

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
// Legacy roles collapse to the two-role model: admin stays admin; contributor
// and reader both map to guest.
const ROLE_MAP = { admin: "admin", contributor: "guest", reader: "guest", guest: "guest" };

tx(() => {
  for (const u of inviteList) {
    const email = u.email.toLowerCase().trim();
    const role = ROLE_MAP[u.role] || "guest";
    const existing = repo.userByEmail(email);
    if (!existing) {
      repo.createUser({ email, role, status: u.active === false ? "disabled" : "pending" });
    } else {
      // don't clobber an already-registered user's role unless they're the bootstrap admin
      if (email === bootstrapEmail) repo.setUserRole(existing.id, "admin");
      else if (!["admin", "guest"].includes(existing.role)) repo.setUserRole(existing.id, role);
    }
  }
});

// ---- bootstrap admin ------------------------------------------------------
const admin = repo.userByEmail(bootstrapEmail);
if (!admin) {
  repo.createUser({ email: bootstrapEmail, role: "admin", status: "pending" });
} else if (admin.role !== "admin") {
  repo.setUserRole(admin.id, "admin");
}
if (bootstrapPassword && admin) {
  const hash = bcrypt.hashSync(bootstrapPassword, 10);
  repo.setUserPassword(admin.id, hash);
  console.log(`  ↳ bootstrap admin ${bootstrapEmail} password set (dev only).`);
}

// ---- summary --------------------------------------------------------------
const count = (t) => getDb().prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
console.log(
  `\nseed complete ✅\n` +
    `  events=${count("events")} flashcards=${count("flashcards")} quizzes=${count("quizzes")} ` +
    `frq=${count("frq")} terms=${count("terms")} users=${count("users")}\n` +
    `  admin invite: ${bootstrapEmail} (claim at /login)` +
    (bootstrapPassword ? "" : " — set BOOTSTRAP_ADMIN_PASSWORD in .env.local for instant dev sign-in")
);

function slug(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
