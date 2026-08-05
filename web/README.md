# APUSH Interactive Atlas

An interactive, College-Board-aligned **AP U.S. History** study site built
around a timeline-driven map of historical events, with period overviews,
flashcards, LEQ/DBQ/SAQ practice, quizzes, role-based admin tools, and a
statistics dashboard.

Built with **Next.js (App Router) + Tailwind CSS + React-Leaflet**, a
**SQLite** database, and JWT session auth. Content lives in version-controlled
JSON and is enriched from Eric Foner's *Give Me Liberty!* glossaries.

---

## ✨ Features

| Area | What it does |
| --- | --- |
| **Interactive Atlas** | A US-centered Leaflet map of 150+ historically-placed events. Drag the timeline, filter by period and College Board theme, and **search by event, place, person, or keyword** — results appear in a list and open a full explanation (the map no longer yanks around on every search). |
| **Periods** | Overviews, 55–90 key terms per period, the seven College Board themes, real portraits of key figures, and a period banner image — all nine APUSH periods. |
| **Flashcards** | Quizlet-style flip cards (term ↔ definition), **50+ per period (550+ total)**, drawn from the *Give Me Liberty!* glossaries and study guide. Click or `Space` to flip; `←`/`→` to navigate. |
| **LEQ · DBQ · SAQ** | Free-response prompts in the style of past College Board exams, with rubric guidance for each type. |
| **Quizzes** | **30 MCQs per period (270+ total)**, each with **per-option rationale** explaining why the right answer is right and why every distractor is wrong. |
| **Themes** | Four site-wide palettes (Parchment, Midnight, Academic, Sepia) via a one-click switcher that persists. |
| **Roles & admin** | Self sign-up with two roles — **admin** and **visitor**. Anyone can create a read-only visitor account; admins get a panel to **invite users, manage roles, and do full CRUD on every content type** (events, flashcards, MCQs, FRQ, terms). |
| **Statistics** | An admin dashboard (`/stats`) of per-event and per-period focus hotspots plus site usage (sessions, page views, trends). |
| **Real images** | Period banners and figure portraits pulled live from Wikipedia (public domain / freely licensed), with graceful fallbacks. |

---

## 🚀 Quick start

Requirements: **Node.js 18.17+** (20/22 LTS recommended), npm, and a **Postgres**
database. For local dev, the easiest is a one-shot Docker container:

```bash
docker run -d --name apush-pg -p 5432:5432 \
  -e POSTGRES_DB=apush -e POSTGRES_PASSWORD=postgres postgres:16
```

(No Docker? Create a free DB on [Neon](https://neon.tech) or
[Supabase](https://supabase.com) and use its connection string.)

Then:

```bash
cd web
cp .env.example .env.local     # set DATABASE_URL, AUTH_SECRET, admin password
npm install
npm run seed                   # create Postgres schema + load content + admin
npm run dev                    # http://localhost:3000
```

`DATABASE_URL` example (local Docker): `postgresql://postgres:postgres@localhost:5432/apush`.

Then open the site — first-time visitors are sent to **/signup** to create a
visitor account, or sign in with the seeded admin:

> **Username:** `admin`  ·  **Password:** `ChangeMeBeforeDeploy`  *(demo only — change before deploy)*

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the full, from-scratch walkthrough,
including **Vercel** (Vercel Postgres / Neon).

---

## ✅ Validate, test, build

```bash
npm run validate:data   # validate every record's schema
npm run test:filters    # unit tests for atlas filtering logic
npm run build           # production build (Node server)
npm run start           # serve the production build ($PORT or 3000)
```

---

## 🗂️ Project structure

```
web/
├─ src/
│  ├─ app/                 # Next.js App Router pages + API routes
│  │  ├─ page.jsx          # Home: hero + Interactive Atlas
│  │  ├─ periods/page.jsx  # period overviews, terms, themes, figures
│  │  ├─ flashcards/page.jsx
│  │  ├─ frq/page.jsx      # LEQ / DBQ / SAQ
│  │  ├─ quiz/page.jsx     # MCQ quizzes (per-option rationale)
│  │  ├─ admin/page.jsx    # Admin panel (admin-only): users + content editor
│  │  ├─ stats/page.jsx    # Statistics dashboard (admin-only)
│  │  ├─ login/page.jsx
│  │  ├─ api/              # auth, session, invites, content CRUD, stats
│  │  ├─ layout.jsx · globals.css
│  ├─ components/          # AtlasApp, AtlasMap, FilterPanel, TimelineSlider,
│  │                        # EventDrawer, FigureCard, WikiImage, Navbar,
│  │                        # AccessGate, StatsTracker, admin/{ContentEditor,UsersPanel}
│  ├─ lib/
│  │  ├─ db/index.js       # SQLite repository (swappable to Postgres)
│  │  ├─ auth/             # JWT session + role gating (jose + bcryptjs)
│  │  ├─ auth.jsx          # client useAuth() hook
│  │  ├─ content/          # content registry + field schema
│  │  ├─ theme.jsx         # theme provider
│  │  ├─ filterEvents.js   # pure filtering logic (unit-tested)
│  │  ├─ stats.js          # client analytics ingest
│  │  └─ api.js            # client fetch helpers
│  ├─ middleware.js        # edge RBAC gate (sign-in required; admin areas)
│  └─ data/                # content JSON — single source of truth (seeded into the DB)
├─ scripts/                # build_data.py, mcq_bank.py, extract_terms.py,
│                          # validate-data.mjs, seed.mjs  (see CONTRIBUTING.md)
├─ __tests__/filterEvents.test.mjs
└─ next.config.mjs
```

### Data flow

```
src/data/*.json  ──(npm run seed)──▶  SQLite  ──▶  /api/content/*  ──▶  pages
       ▲                                  │
scripts/build_data.py + extract_terms.py │
                                         └─ admin CRUD writes back here (live)
```

The JSON is the durable, version-controlled source of truth; `npm run seed`
loads it into SQLite; pages read live from the API so admin edits appear
immediately. See **[CONTRIBUTING.md](./CONTRIBUTING.md)**.

---

## 🔐 Access & roles

- **Sign up / log in.** Anyone can create an account at **/signup** with a
  **username + password** (email and an optional **display name**). Login at
  **/login** accepts either a **username or email** plus password. The session
  is a signed JWT in an httpOnly cookie; passwords are hashed with bcrypt.
- **Display name.** Each account has an optional display name shown across the
  site (navbar, comments on data, admin lists). Users edit their own at
  **/account** anytime — no admin needed (username, email, and role remain
  admin-managed).
- **Two roles:**
  - **visitor** (default for self sign-up) — read-only. Can view and fully
    interact with the atlas (map, timeline, Period 1–9 filter, search, event
    cards), flashcards, FRQ, and quizzes. **Cannot** edit/import/delete content,
    manage users, change site config, or open `/admin` or `/stats`.
  - **admin** — full access: content CRUD, user/role management, `/admin`,
    `/stats`. The first admin is seeded (below); additional admins are created
    via the admin panel or `npm run create:admin -- <username> <password>`.
- **Default admin (demo):** username `admin`, password `ChangeMeBeforeDeploy`,
  seeded on `npm run seed` (override via `BOOTSTRAP_ADMIN_USERNAME` /
  `BOOTSTRAP_ADMIN_PASSWORD` in `.env.local`).
- **First-time flow:** an unauthenticated visitor hitting the site is routed to
  `/login`, which forwards to `/signup` on first visit. After signing up they're
  logged in and land on the atlas. Returning users sign in at `/login`.
- **Permissions** are defined as a plain data table in
  [`src/lib/permissions.js`](./src/lib/permissions.js) (`can(role, permission)`)
  — `canManageEvents`, `canImportData`, `canEditSiteConfig`, etc. — so it can be
  swapped for NextAuth / Supabase / a custom backend later without touching call
  sites. Access is enforced by `src/middleware.js` (Edge) for every protected
  route/API, with the role re-checked server-side on writes.

> ⚠️ **Demo/course-project auth — not production-hardened.** This uses real
> password hashing (bcrypt) + signed JWT cookies + server-side authorization,
> but before real use you must: change the default admin password, set a strong
> `AUTH_SECRET`, serve over HTTPS, and back up the SQLite file (it holds users,
> and stats). Do not expose the default `admin / ChangeMeBeforeDeploy`
> credentials on the public internet.

---

## ✏️ Editing content

Three ways, all documented in **[CONTRIBUTING.md](./CONTRIBUTING.md)**:

1. **Admin UI** (`/admin → Content editor`) — instant, live, no redeploy.
2. **Python source** — `scripts/build_data.py` + `scripts/mcq_bank.py` +
   `scripts/extract_terms.py`, then `npm run validate:data && npm run seed`.
3. **Direct JSON** in `src/data/*.json`, then validate + seed.

---

## 📐 Record schemas

Every record follows the Content & Data Audit Guide; `npm run validate:data`
enforces it. See CONTRIBUTING.md for the full field list per type. The review
ladder is `seed → checked → reviewed → final`.

---

## 📚 Attribution & accuracy

- Historical content is aligned to the College Board APUSH framework and
  cross-referenced with Eric Foner, *Give Me Liberty!* (see `sources` on each
  event/term). MCQs and FRQ prompts are authored in the style of past exams.
- Portraits and period images are fetched live from **Wikipedia**.
- AP and Advanced Placement are trademarks of the College Board. This project is
  **not affiliated with or endorsed by the College Board.** Always verify
  against the current CED and released exams before timed practice.
