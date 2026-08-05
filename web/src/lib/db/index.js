// src/lib/db/index.js
// ----------------------------------------------------------------------------
// SQLite repository for the APUSH Atlas. All server-side data access (content,
// users/invites, stats) goes through here so the underlying engine can be
// swapped (e.g. to Postgres for serverless) by replacing this one file.
//
// IMPORTANT: this module imports `better-sqlite3`, a native Node addon. Call
// getDb()/repo ONLY from the Node runtime — API route handlers
// (src/app/api/**), server components, and scripts (seed.mjs). NEVER from
// middleware.js (Edge runtime) or client components ("use client").
//
// The connection is opened LAZILY (on first getDb() call), not at import time.
// This matters because Next.js imports route modules during `next build` to
// collect page data; opening the DB at import would deadlock the build.
// ----------------------------------------------------------------------------
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const DB_PATH = process.env.DB_PATH || join(process.cwd(), ".data", "apush.db");

let _db = null;

function open() {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  const conn = new Database(DB_PATH);
  conn.pragma("journal_mode = WAL");
  conn.pragma("foreign_keys = ON");
  initSchema(conn);
  migrateUsers(conn);
  return conn;
}

// Lazily open (and cache) the connection. Idempotent across hot reloads in dev
// via globalThis; in a single server process all requests share one connection.
export function getDb() {
  if (_db) return _db;
  _db = globalThis.__apushDb ?? null;
  if (!_db) {
    _db = open();
    if (process.env.NODE_ENV !== "production") globalThis.__apushDb = _db;
  }
  return _db;
}

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------
function initSchema(conn) {
  conn.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT UNIQUE COLLATE NOCASE,
      username      TEXT UNIQUE COLLATE NOCASE,
      display_name  TEXT,
      password_hash TEXT,
      role          TEXT NOT NULL DEFAULT 'visitor'
                    CHECK (role IN ('admin','visitor')),
      status        TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','active','disabled')),
      created_at    INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS events (
      id            TEXT PRIMARY KEY,
      period        INTEGER NOT NULL,
      year          INTEGER NOT NULL,
      title         TEXT NOT NULL,
      lat           REAL NOT NULL,
      lng           REAL NOT NULL,
      city          TEXT,
      description   TEXT,
      ap_theme      TEXT,
      significance  TEXT,
      keywords      TEXT,
      sources       TEXT,
      review_status TEXT NOT NULL DEFAULT 'seed'
    );
    CREATE INDEX IF NOT EXISTS idx_events_period ON events(period);
    CREATE INDEX IF NOT EXISTS idx_events_year ON events(year);

    CREATE TABLE IF NOT EXISTS flashcards (
      id     TEXT PRIMARY KEY,
      period INTEGER NOT NULL,
      front  TEXT NOT NULL,
      back   TEXT NOT NULL,
      source TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_flashcards_period ON flashcards(period);

    CREATE TABLE IF NOT EXISTS quizzes (
      id                   INTEGER PRIMARY KEY AUTOINCREMENT,
      period               INTEGER NOT NULL,
      stem                 TEXT NOT NULL,
      options              TEXT NOT NULL,
      answer               INTEGER NOT NULL,
      explanation          TEXT,
      option_explanations  TEXT,
      review_status        TEXT NOT NULL DEFAULT 'seed'
    );
    CREATE INDEX IF NOT EXISTS idx_quizzes_period ON quizzes(period);

    CREATE TABLE IF NOT EXISTS frq (
      id            TEXT PRIMARY KEY,
      period        INTEGER NOT NULL,
      type          TEXT NOT NULL CHECK (type IN ('LEQ','DBQ','SAQ')),
      prompt        TEXT NOT NULL,
      notes         TEXT,
      review_status TEXT NOT NULL DEFAULT 'seed'
    );
    CREATE INDEX IF NOT EXISTS idx_frq_period ON frq(period);

    CREATE TABLE IF NOT EXISTS terms (
      id         TEXT PRIMARY KEY,
      period     INTEGER NOT NULL,
      term       TEXT NOT NULL,
      definition TEXT NOT NULL,
      source     TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_terms_period ON terms(period);

    CREATE TABLE IF NOT EXISTS stats_events (
      id     INTEGER PRIMARY KEY AUTOINCREMENT,
      type   TEXT NOT NULL CHECK (type IN ('event_focus','page_view','session_start')),
      target TEXT,
      period INTEGER,
      ts     INTEGER NOT NULL DEFAULT (unixepoch())
    );
    CREATE INDEX IF NOT EXISTS idx_stats_ts ON stats_events(ts);
    CREATE INDEX IF NOT EXISTS idx_stats_type_target ON stats_events(type, target);
  `);
}

// ---------------------------------------------------------------------------
// users-table migration: older DBs had no `username` column and used
// CHECK(role IN ('admin','guest')). Rebuild once (idempotent) to add username,
// make email optional, switch the read-only role to 'visitor', and map any
// legacy 'guest' rows to 'visitor'. Fresh DBs already match, so this is a no-op.
// ---------------------------------------------------------------------------
function migrateUsers(conn) {
  const cols = conn.prepare("PRAGMA table_info(users)").all().map((c) => c.name);
  if (cols.includes("username")) {
    // Already past the username rebuild. Add display_name if it's missing
    // (databases migrated before this field existed).
    if (!cols.includes("display_name")) {
      conn.exec("ALTER TABLE users ADD COLUMN display_name TEXT");
    }
    // Normalize any stray legacy role values.
    conn.prepare("UPDATE users SET role = 'visitor' WHERE role = 'guest'").run();
    return;
  }
  conn.exec(`
    ALTER TABLE users RENAME TO users_old;
  `);
  conn.exec(`
    CREATE TABLE users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT UNIQUE COLLATE NOCASE,
      username      TEXT UNIQUE COLLATE NOCASE,
      display_name  TEXT,
      password_hash TEXT,
      role          TEXT NOT NULL DEFAULT 'visitor'
                    CHECK (role IN ('admin','visitor')),
      status        TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','active','disabled')),
      created_at    INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);
  conn.exec(`
    INSERT INTO users (id, email, username, password_hash, role, status, created_at)
    SELECT id, email, NULL, password_hash,
           CASE WHEN role = 'guest' THEN 'visitor' ELSE role END,
           status, created_at
    FROM users_old;
    DROP TABLE users_old;
  `);
}

// ---------------------------------------------------------------------------
// JSON column helpers
// ---------------------------------------------------------------------------
const J = (v, fallback = []) => {
  if (v === undefined || v === null || v === "") return fallback;
  try {
    return JSON.parse(v);
  } catch {
    return fallback;
  }
};
const Jstr = (v) => JSON.stringify(v ?? []);

// ---------------------------------------------------------------------------
// Mappers (DB row -> API shape)
// ---------------------------------------------------------------------------
const eventFromRow = (r) =>
  r && {
    id: r.id,
    period: r.period,
    year: r.year,
    title: r.title,
    lat: r.lat,
    lng: r.lng,
    city: r.city,
    description: r.description,
    apTheme: J(r.ap_theme),
    significance: r.significance,
    keywords: J(r.keywords),
    sources: r.sources,
    reviewStatus: r.review_status,
  };

const cardFromRow = (r) =>
  r && { id: r.id, period: r.period, front: r.front, back: r.back, source: r.source ?? null };

const quizFromRow = (r) =>
  r && {
    id: r.id,
    period: r.period,
    stem: r.stem,
    options: J(r.options),
    answer: r.answer,
    explanation: r.explanation,
    optionExplanations: r.option_explanations ? J(r.option_explanations, []) : null,
    reviewStatus: r.review_status,
  };

const frqFromRow = (r) =>
  r && {
    id: r.id,
    period: r.period,
    type: r.type,
    prompt: r.prompt,
    notes: r.notes ?? null,
    reviewStatus: r.review_status,
  };

const termFromRow = (r) =>
  r && { id: r.id, period: r.period, term: r.term, definition: r.definition, source: r.source ?? null };

const userFromRow = (r) =>
  r && {
    id: r.id,
    email: r.email,
    username: r.username,
    displayName: r.display_name ?? null,
    role: r.role,
    status: r.status,
    hasPassword: !!r.password_hash,
    createdAt: r.created_at,
  };

// ---------------------------------------------------------------------------
// Repository. Each method opens the connection lazily via getDb() so importing
// this module never touches the database.
// ---------------------------------------------------------------------------
export const repo = {
  // events
  allEvents: () => getDb().prepare("SELECT * FROM events ORDER BY year").all().map(eventFromRow),
  eventById: (id) => eventFromRow(getDb().prepare("SELECT * FROM events WHERE id = ?").get(id)),
  eventsByPeriod: (p) => getDb().prepare("SELECT * FROM events WHERE period = ? ORDER BY year").all(p).map(eventFromRow),

  // flashcards
  allFlashcards: () => getDb().prepare("SELECT * FROM flashcards ORDER BY period, id").all().map(cardFromRow),
  flashcardsByPeriod: (p) => getDb().prepare("SELECT * FROM flashcards WHERE period = ? ORDER BY id").all(p).map(cardFromRow),

  // quizzes
  allQuizzes: () => getDb().prepare("SELECT * FROM quizzes ORDER BY period, id").all().map(quizFromRow),
  quizzesByPeriod: (p) => getDb().prepare("SELECT * FROM quizzes WHERE period = ? ORDER BY id").all(p).map(quizFromRow),

  // frq
  allFrq: () => getDb().prepare("SELECT * FROM frq ORDER BY period, type, id").all().map(frqFromRow),

  // terms
  allTerms: () => getDb().prepare("SELECT * FROM terms ORDER BY period, term").all().map(termFromRow),
  termsByPeriod: (p) => getDb().prepare("SELECT * FROM terms WHERE period = ? ORDER BY term").all(p).map(termFromRow),

  // ---- users / invites ----------------------------------------------------
  allUsers: () =>
    getDb()
      .prepare("SELECT * FROM users ORDER BY created_at, COALESCE(username, email)")
      .all()
      .map(userFromRow),
  userByEmail: (email) => getDb().prepare("SELECT * FROM users WHERE email = ?").get(email ?? ""),
  userByUsername: (username) =>
    getDb().prepare("SELECT * FROM users WHERE username = ?").get(username ?? ""),
  // Look up by username OR email (login accepts either). Returns the raw row.
  userByIdentifier: (identifier) => {
    const id = String(identifier || "").trim();
    if (!id) return undefined;
    return (
      getDb().prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE").get(id) ||
      getDb().prepare("SELECT * FROM users WHERE username = ? COLLATE NOCASE").get(id)
    );
  },
  userById: (id) => getDb().prepare("SELECT * FROM users WHERE id = ?").get(id),
  createUser: ({ email = null, username = null, displayName = null, role = "visitor", status = "pending", passwordHash = null }) => {
    getDb()
      .prepare("INSERT INTO users (email, username, display_name, role, status, password_hash) VALUES (?,?,?,?,?,?)")
      .run(email, username, displayName, role, status, passwordHash);
    return repo.userById(
      getDb().prepare("SELECT last_insert_rowid() AS id").get().id
    );
  },
  setUserDisplayName: (id, displayName) =>
    getDb().prepare("UPDATE users SET display_name = ? WHERE id = ?").run(displayName, id),
  setUserRole: (id, role) => getDb().prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id),
  setUserStatus: (id, status) => getDb().prepare("UPDATE users SET status = ? WHERE id = ?").run(status, id),
  setUserPassword: (id, hash) =>
    getDb().prepare("UPDATE users SET password_hash = ?, status = 'active' WHERE id = ?").run(hash, id),
  deleteUser: (id) => getDb().prepare("DELETE FROM users WHERE id = ?").run(id),

  // ---- content writes (admin) --------------------------------------------
  upsertEvent: (e) =>
    getDb()
      .prepare(
        `INSERT INTO events (id,period,year,title,lat,lng,city,description,ap_theme,significance,keywords,sources,review_status)
         VALUES (@id,@period,@year,@title,@lat,@lng,@city,@description,@ap_theme,@significance,@keywords,@sources,@review_status)
         ON CONFLICT(id) DO UPDATE SET
           period=excluded.period, year=excluded.year, title=excluded.title, lat=excluded.lat,
           lng=excluded.lng, city=excluded.city, description=excluded.description,
           ap_theme=excluded.ap_theme, significance=excluded.significance, keywords=excluded.keywords,
           sources=excluded.sources, review_status=excluded.review_status`
      )
      .run({
        id: e.id,
        period: e.period,
        year: e.year,
        title: e.title,
        lat: e.lat,
        lng: e.lng,
        city: e.city ?? "",
        description: e.description ?? "",
        ap_theme: Jstr(e.apTheme),
        significance: e.significance ?? "",
        keywords: Jstr(e.keywords),
        sources: e.sources ?? "",
        review_status: e.reviewStatus ?? "seed",
      }),
  deleteEvent: (id) => getDb().prepare("DELETE FROM events WHERE id = ?").run(id),

  upsertFlashcard: (c) =>
    getDb()
      .prepare(
        `INSERT INTO flashcards (id,period,front,back,source)
         VALUES (@id,@period,@front,@back,@source)
         ON CONFLICT(id) DO UPDATE SET
           period=excluded.period, front=excluded.front, back=excluded.back, source=excluded.source`
      )
      .run({ id: c.id, period: c.period, front: c.front, back: c.back, source: c.source ?? null }),
  deleteFlashcard: (id) => getDb().prepare("DELETE FROM flashcards WHERE id = ?").run(id),

  upsertQuiz: (q) => {
    if (q.id) {
      getDb()
        .prepare(
          `INSERT INTO quizzes (id,period,stem,options,answer,explanation,option_explanations,review_status)
           VALUES (@id,@period,@stem,@options,@answer,@explanation,@option_explanations,@review_status)
           ON CONFLICT(id) DO UPDATE SET
             period=excluded.period, stem=excluded.stem, options=excluded.options, answer=excluded.answer,
             explanation=excluded.explanation, option_explanations=excluded.option_explanations,
             review_status=excluded.review_status`
        )
        .run({
          id: q.id, period: q.period, stem: q.stem, options: Jstr(q.options), answer: q.answer,
          explanation: q.explanation ?? "", option_explanations: q.optionExplanations ? Jstr(q.optionExplanations) : null,
          review_status: q.reviewStatus ?? "seed",
        });
      return q.id;
    }
    const info = getDb()
      .prepare(
        `INSERT INTO quizzes (period,stem,options,answer,explanation,option_explanations,review_status)
         VALUES (@period,@stem,@options,@answer,@explanation,@option_explanations,@review_status)`
      )
      .run({
        period: q.period, stem: q.stem, options: Jstr(q.options), answer: q.answer,
        explanation: q.explanation ?? "", option_explanations: q.optionExplanations ? Jstr(q.optionExplanations) : null,
        review_status: q.reviewStatus ?? "seed",
      });
    return Number(info.lastInsertRowid);
  },
  deleteQuiz: (id) => getDb().prepare("DELETE FROM quizzes WHERE id = ?").run(id),

  upsertFrq: (f) =>
    getDb()
      .prepare(
        `INSERT INTO frq (id,period,type,prompt,notes,review_status)
         VALUES (@id,@period,@type,@prompt,@notes,@review_status)
         ON CONFLICT(id) DO UPDATE SET
           period=excluded.period, type=excluded.type, prompt=excluded.prompt,
           notes=excluded.notes, review_status=excluded.review_status`
      )
      .run({
        id: f.id, period: f.period, type: f.type, prompt: f.prompt,
        notes: f.notes ?? null, review_status: f.reviewStatus ?? "seed",
      }),
  deleteFrq: (id) => getDb().prepare("DELETE FROM frq WHERE id = ?").run(id),

  upsertTerm: (t) =>
    getDb()
      .prepare(
        `INSERT INTO terms (id,period,term,definition,source)
         VALUES (@id,@period,@term,@definition,@source)
         ON CONFLICT(id) DO UPDATE SET
           period=excluded.period, term=excluded.term, definition=excluded.definition, source=excluded.source`
      )
      .run({ id: t.id, period: t.period, term: t.term, definition: t.definition, source: t.source ?? null }),
  deleteTerm: (id) => getDb().prepare("DELETE FROM terms WHERE id = ?").run(id),

  // ---- stats --------------------------------------------------------------
  recordStat: ({ type, target = null, period = null }) => {
    if (!["event_focus", "page_view", "session_start"].includes(type)) return;
    getDb()
      .prepare("INSERT INTO stats_events (type, target, period) VALUES (?,?,?)")
      .run(type, target, period);
  },
  statsSummary: () => {
    const db = getDb();
    const eventFocus = db
      .prepare(
        `SELECT target, period, COUNT(*) n FROM stats_events
         WHERE type='event_focus' GROUP BY target ORDER BY n DESC LIMIT 20`
      )
      .all();
    const perPeriod = db
      .prepare(
        `SELECT period, COUNT(*) n FROM stats_events
         WHERE type='event_focus' GROUP BY period ORDER BY period`
      )
      .all();
    const pageViews = db
      .prepare(
        `SELECT target, COUNT(*) n FROM stats_events
         WHERE type='page_view' GROUP BY target ORDER BY n DESC LIMIT 15`
      )
      .all();
    const totals = db
      .prepare(`SELECT type, COUNT(*) n FROM stats_events GROUP BY type`)
      .all()
      .reduce((acc, r) => ((acc[r.type] = r.n), acc), {});
    const daily = db
      .prepare(
        `SELECT (ts/86400) day, COUNT(*) n FROM stats_events
         WHERE type='page_view' GROUP BY day ORDER BY day DESC LIMIT 14`
      )
      .all()
      .reverse(); // chronological for charting
    return { eventFocus, perPeriod, pageViews, totals, daily };
  },
};
