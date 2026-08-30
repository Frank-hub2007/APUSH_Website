// src/lib/db/index.js
// ----------------------------------------------------------------------------
// PostgreSQL repository for the APUSH Atlas. All server-side data access
// (content, users/invites, stats) goes through here so the underlying engine
// can be swapped by replacing this one file.
//
// Driver: `pg` (node-postgres), via a small connection Pool. On serverless
// hosts (Vercel) point `DATABASE_URL` at a POOLED connection string (PgBouncer
// / Supavisor / Neon pooler) and keep `max` small — each function instance gets
// its own pool.
//
// IMPORTANT: import this module only from the Node runtime — API route
// handlers, server components, and scripts. NEVER from middleware.js (Edge) or
// client components. The pool is created lazily on first query, so importing
// the module (as `next build` does to collect page data) does NOT connect.
// ----------------------------------------------------------------------------
import pg from "pg";

const { Pool } = pg;

let _pool = globalThis.__apushPg ?? null;

// Vercel Postgres / Neon integrations may inject POSTGRES_* instead of DATABASE_URL.
function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL
  );
}

function getPool() {
  if (_pool) return _pool;
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Set it to a Postgres connection string (see .env.example)."
    );
  }
  _pool = new Pool({
    connectionString,
    max: 5, // small pool — serverless-friendly; use the pooled DB URL
  });
  if (process.env.NODE_ENV !== "production") globalThis.__apushPg = _pool;
  return _pool;
}

// `query` is the single entry point the repository uses.
export function query(text, params) {
  return getPool().query(text, params);
}

// For scripts that need transactional multi-statement control.
export function getPoolClient() {
  return getPool().connect();
}

export async function closePool() {
  if (_pool) {
    await _pool.end();
    _pool = null;
    globalThis.__apushPg = null;
  }
}

// ---------------------------------------------------------------------------
// Schema — created/updated by ensureSchema() (called from scripts/seed.mjs).
// Idempotent (IF NOT EXISTS). JSON-shaped columns are TEXT holding a JSON
// string so the existing J()/Jstr() mappers work unchanged.
// ---------------------------------------------------------------------------
export async function ensureSchema() {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      email         TEXT,
      username      TEXT,
      display_name  TEXT,
      password_hash TEXT,
      role          TEXT NOT NULL DEFAULT 'visitor'
                    CHECK (role IN ('admin','visitor')),
      status        TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','active','disabled')),
      created_at    BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::bigint)
    );
  `);
  // Functional (case-insensitive) unique indexes; allow multiple NULLs.
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower ON users (LOWER(email)) WHERE email IS NOT NULL;`
  );
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (LOWER(username)) WHERE username IS NOT NULL;`
  );
  // Tidy any legacy role value (no-op on a fresh DB).
  await pool.query("UPDATE users SET role = 'visitor' WHERE role = 'guest';");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id            TEXT PRIMARY KEY,
      period        INTEGER NOT NULL,
      year          INTEGER NOT NULL,
      title         TEXT NOT NULL,
      lat           DOUBLE PRECISION NOT NULL,
      lng           DOUBLE PRECISION NOT NULL,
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
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS flashcards (
      id     TEXT PRIMARY KEY,
      period INTEGER NOT NULL,
      front  TEXT NOT NULL,
      back   TEXT NOT NULL,
      source TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_flashcards_period ON flashcards(period);
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id                   SERIAL PRIMARY KEY,
      period               INTEGER NOT NULL,
      stem                 TEXT NOT NULL,
      options              TEXT NOT NULL,
      answer               INTEGER NOT NULL,
      explanation          TEXT,
      option_explanations  TEXT,
      review_status        TEXT NOT NULL DEFAULT 'seed'
    );
    CREATE INDEX IF NOT EXISTS idx_quizzes_period ON quizzes(period);
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS frq (
      id            TEXT PRIMARY KEY,
      period        INTEGER NOT NULL,
      type          TEXT NOT NULL CHECK (type IN ('LEQ','DBQ','SAQ')),
      prompt        TEXT NOT NULL,
      notes         TEXT,
      review_status TEXT NOT NULL DEFAULT 'seed'
    );
    CREATE INDEX IF NOT EXISTS idx_frq_period ON frq(period);
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS terms (
      id         TEXT PRIMARY KEY,
      period     INTEGER NOT NULL,
      term       TEXT NOT NULL,
      definition TEXT NOT NULL,
      source     TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_terms_period ON terms(period);
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS stats_events (
      id     SERIAL PRIMARY KEY,
      type   TEXT NOT NULL CHECK (type IN ('event_focus','page_view','session_start')),
      target TEXT,
      period INTEGER,
      ts     BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::bigint)
    );
    CREATE INDEX IF NOT EXISTS idx_stats_ts ON stats_events(ts);
    CREATE INDEX IF NOT EXISTS idx_stats_type_target ON stats_events(type, target);
  `);
}

// ---------------------------------------------------------------------------
// JSON column helpers (columns are TEXT holding a JSON string)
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
// Repository. All methods are async; callers must `await`.
// ---------------------------------------------------------------------------
export const repo = {
  // events
  allEvents: async () =>
    (await query("SELECT * FROM events ORDER BY year")).rows.map(eventFromRow),
  eventById: async (id) =>
    eventFromRow((await query("SELECT * FROM events WHERE id = $1", [id])).rows[0]),
  eventsByPeriod: async (p) =>
    (await query("SELECT * FROM events WHERE period = $1 ORDER BY year", [p])).rows.map(eventFromRow),

  // flashcards
  allFlashcards: async () =>
    (await query("SELECT * FROM flashcards ORDER BY period, id")).rows.map(cardFromRow),
  flashcardsByPeriod: async (p) =>
    (await query("SELECT * FROM flashcards WHERE period = $1 ORDER BY id", [p])).rows.map(cardFromRow),

  // quizzes
  allQuizzes: async () =>
    (await query("SELECT * FROM quizzes ORDER BY period, id")).rows.map(quizFromRow),
  quizzesByPeriod: async (p) =>
    (await query("SELECT * FROM quizzes WHERE period = $1 ORDER BY id", [p])).rows.map(quizFromRow),

  // frq
  allFrq: async () =>
    (await query("SELECT * FROM frq ORDER BY period, type, id")).rows.map(frqFromRow),

  // terms
  allTerms: async () =>
    (await query("SELECT * FROM terms ORDER BY period, term")).rows.map(termFromRow),
  termsByPeriod: async (p) =>
    (await query("SELECT * FROM terms WHERE period = $1 ORDER BY term", [p])).rows.map(termFromRow),

  // ---- users / invites ----------------------------------------------------
  allUsers: async () =>
    (await query("SELECT * FROM users ORDER BY created_at, COALESCE(username, email)")).rows.map(
      userFromRow
    ),
  userByEmail: async (email) =>
    (await query("SELECT * FROM users WHERE LOWER(email) = LOWER($1)", [email ?? ""])).rows[0],
  userByUsername: async (username) =>
    (await query("SELECT * FROM users WHERE LOWER(username) = LOWER($1)", [username ?? ""])).rows[0],
  // Look up by username OR email (login accepts either). Returns the raw row.
  userByIdentifier: async (identifier) => {
    const id = String(identifier || "").trim();
    if (!id) return undefined;
    const { rows } = await query(
      "SELECT * FROM users WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)",
      [id]
    );
    return rows[0];
  },
  userById: async (id) => (await query("SELECT * FROM users WHERE id = $1", [id])).rows[0],
  createUser: async ({
    email = null,
    username = null,
    displayName = null,
    role = "visitor",
    status = "pending",
    passwordHash = null,
  }) => {
    const { rows } = await query(
      `INSERT INTO users (email, username, display_name, role, status, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [email, username, displayName, role, status, passwordHash]
    );
    return rows[0];
  },
  setUserDisplayName: async (id, displayName) =>
    query("UPDATE users SET display_name = $1 WHERE id = $2", [displayName, id]),
  setUserRole: async (id, role) => query("UPDATE users SET role = $1 WHERE id = $2", [role, id]),
  setUserStatus: async (id, status) =>
    query("UPDATE users SET status = $1 WHERE id = $2", [status, id]),
  setUserPassword: async (id, hash) =>
    query("UPDATE users SET password_hash = $1, status = 'active' WHERE id = $2", [hash, id]),
  deleteUser: async (id) => query("DELETE FROM users WHERE id = $1", [id]),

  // ---- content writes (admin) --------------------------------------------
  upsertEvent: async (e) =>
    query(
      `INSERT INTO events (id,period,year,title,lat,lng,city,description,ap_theme,significance,keywords,sources,review_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT(id) DO UPDATE SET
         period=EXCLUDED.period, year=EXCLUDED.year, title=EXCLUDED.title, lat=EXCLUDED.lat,
         lng=EXCLUDED.lng, city=EXCLUDED.city, description=EXCLUDED.description,
         ap_theme=EXCLUDED.ap_theme, significance=EXCLUDED.significance, keywords=EXCLUDED.keywords,
         sources=EXCLUDED.sources, review_status=EXCLUDED.review_status`,
      [
        e.id,
        e.period,
        e.year,
        e.title,
        e.lat,
        e.lng,
        e.city ?? "",
        e.description ?? "",
        Jstr(e.apTheme),
        e.significance ?? "",
        Jstr(e.keywords),
        e.sources ?? "",
        e.reviewStatus ?? "seed",
      ]
    ),
  deleteEvent: async (id) => query("DELETE FROM events WHERE id = $1", [id]),

  upsertFlashcard: async (c) =>
    query(
      `INSERT INTO flashcards (id,period,front,back,source)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT(id) DO UPDATE SET
         period=EXCLUDED.period, front=EXCLUDED.front, back=EXCLUDED.back, source=EXCLUDED.source`,
      [c.id, c.period, c.front, c.back, c.source ?? null]
    ),
  deleteFlashcard: async (id) => query("DELETE FROM flashcards WHERE id = $1", [id]),

  upsertQuiz: async (q) => {
    const optExp = q.optionExplanations ? Jstr(q.optionExplanations) : null;
    if (q.id) {
      await query(
        `INSERT INTO quizzes (id,period,stem,options,answer,explanation,option_explanations,review_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT(id) DO UPDATE SET
           period=EXCLUDED.period, stem=EXCLUDED.stem, options=EXCLUDED.options, answer=EXCLUDED.answer,
           explanation=EXCLUDED.explanation, option_explanations=EXCLUDED.option_explanations,
           review_status=EXCLUDED.review_status`,
        [q.id, q.period, q.stem, Jstr(q.options), q.answer, q.explanation ?? "", optExp, q.reviewStatus ?? "seed"]
      );
      return q.id;
    }
    const { rows } = await query(
      `INSERT INTO quizzes (period,stem,options,answer,explanation,option_explanations,review_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [q.period, q.stem, Jstr(q.options), q.answer, q.explanation ?? "", optExp, q.reviewStatus ?? "seed"]
    );
    return rows[0].id;
  },
  deleteQuiz: async (id) => query("DELETE FROM quizzes WHERE id = $1", [id]),

  upsertFrq: async (f) =>
    query(
      `INSERT INTO frq (id,period,type,prompt,notes,review_status)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT(id) DO UPDATE SET
         period=EXCLUDED.period, type=EXCLUDED.type, prompt=EXCLUDED.prompt,
         notes=EXCLUDED.notes, review_status=EXCLUDED.review_status`,
      [f.id, f.period, f.type, f.prompt, f.notes ?? null, f.reviewStatus ?? "seed"]
    ),
  deleteFrq: async (id) => query("DELETE FROM frq WHERE id = $1", [id]),

  upsertTerm: async (t) =>
    query(
      `INSERT INTO terms (id,period,term,definition,source)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT(id) DO UPDATE SET
         period=EXCLUDED.period, term=EXCLUDED.term, definition=EXCLUDED.definition, source=EXCLUDED.source`,
      [t.id, t.period, t.term, t.definition, t.source ?? null]
    ),
  deleteTerm: async (id) => query("DELETE FROM terms WHERE id = $1", [id]),

  // ---- stats --------------------------------------------------------------
  recordStat: async ({ type, target = null, period = null }) => {
    if (!["event_focus", "page_view", "session_start"].includes(type)) return;
    await query("INSERT INTO stats_events (type, target, period) VALUES ($1,$2,$3)", [
      type,
      target,
      period,
    ]);
  },
  statsSummary: async () => {
    const eventFocus = (
      await query(
        `SELECT target, period, COUNT(*)::int AS n FROM stats_events
         WHERE type='event_focus' GROUP BY target, period ORDER BY n DESC LIMIT 20`
      )
    ).rows;
    const perPeriod = (
      await query(
        `SELECT period, COUNT(*)::int AS n FROM stats_events
         WHERE type='event_focus' GROUP BY period ORDER BY period`
      )
    ).rows;
    const pageViews = (
      await query(
        `SELECT target, COUNT(*)::int AS n FROM stats_events
         WHERE type='page_view' GROUP BY target ORDER BY n DESC LIMIT 15`
      )
    ).rows;
    const totalsRows = (
      await query(`SELECT type, COUNT(*)::int AS n FROM stats_events GROUP BY type`)
    ).rows;
    const totals = totalsRows.reduce((acc, r) => ((acc[r.type] = r.n), acc), {});
    const daily = (
      await query(
        `SELECT (ts / 86400)::int AS day, COUNT(*)::int AS n FROM stats_events
         WHERE type='page_view' GROUP BY day ORDER BY day DESC LIMIT 14`
      )
    ).rows.reverse(); // chronological for charting
    return { eventFocus, perPeriod, pageViews, totals, daily };
  },
};
