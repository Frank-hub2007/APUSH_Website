# APUSH Interactive Atlas

An interactive, College-Board-aligned **AP U.S. History** study site built around a timeline-driven map of historical events, with period overviews, flashcards, LEQ/DBQ/SAQ practice, quizzes, and a role-based admin panel.

Built with **Next.js (App Router) + Tailwind CSS + React-Leaflet**, with all content stored as local JSON.

---

## ✨ Features

| Area | What it does |
| --- | --- |
| **Interactive Atlas** | A US-centered Leaflet map of 150+ historically-placed events. Drag the timeline (year range), filter by APUSH period and College Board theme, and search by event, place, person, or keyword. Click any marker to read what happened and why it matters. |
| **Periods** | Overviews, key terms, the seven College Board themes, and real portraits of key figures for all nine APUSH periods. |
| **Flashcards** | Quizlet-style flip cards (term ↔ definition) grouped by period. Click or press `Space` to flip; `←`/`→` to navigate. |
| **LEQ · DBQ · SAQ** | Free-response prompts in the style of past College Board exams, with rubric guidance for each type. |
| **Quizzes** | Per-period multiple-choice practice with instant feedback and explanations. |
| **Access & roles** | Invite-only sign-in (email-based) with three roles — **admin**, **contributor**, **reader** — and an admin panel with hotspot statistics. |

> **Content scope:** This is a strong, accurate **seed dataset** across all nine periods (events, ~75 flashcards, FRQ prompts, MCQs). It is intentionally expandable — every item lives in a JSON file under `src/data/`. See [Editing content](#-editing-content).

---

## 🚀 Quick start

Requirements: **Node.js 18+** and npm.

```bash
cd web
npm install
npm run dev
```

Open <http://localhost:3000>.

### Demo sign-in (invite-only)

The site uses an invite list (`src/data/inviteList.json`). For review and local testing, use any seeded invite on the **Sign in** page:

| Email | Role |
| --- | --- |
| `teacher@apush.edu` | admin |
| `contributor@apush.edu` | contributor |
| `student@apush.edu` | reader |
| `demo@apush.edu` | reader |

> By default the **learning content is viewable without signing in** (so students and reviewers can use it), while the **admin panel** and any edit/contribute actions are role-gated. To lock the entire site behind sign-in, set `GATE_ALL = true` in `src/lib/auth.jsx`.

---

## ✅ Validate, test, build, deploy

These four commands are the canonical verification flow (acceptance criterion #5).

```bash
npm run validate:data   # validate every record's schema (Content Audit Guide)
npm run test:filters    # unit tests for atlas filtering logic
npm run build           # production static build -> ./out
npm run start           # (optional) serve the production build
```

`npm run build` exports a fully static site to **`./out`** (see `next.config.mjs` → `output: "export"`).

### Deploy

Because the build is static, you can host `./out` almost anywhere:

- **Vercel** — import the repo, set the root directory to `web`, and deploy. (No env vars needed.)
- **Netlify / Cloudflare Pages / GitHub Pages** — publish the `./out` folder (build command `npm run build`, publish directory `out`).

No server or database is required for v1.

> 📖 For a fuller, copy-paste walkthrough (prerequisites, every host, GitHub
> Pages base-path setup, post-deploy checklist, troubleshooting), see
> **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

### Maintenance & known follow-ups

- **Upgrade Next.js.** This repo pins `next@14.2.5`, which has a known advisory (see the Next.js security blog). Before going live, bump to the latest patched `14.2.x` (e.g. `npm i next@14.2.35`) and re-run the verification commands above. The build is verified green on `14.2.5`.
- **Harden auth.** Move the client-side invite gate to a real backend (Next.js API routes + a database) for hardened auth and persistent write-CRUD.
- **Expand content.** Grow the seed datasets toward the full target (30 MCQ, 3 LEQ, 2 DBQ, 3 SAQ per period; every key term) in `src/data/*.json` or via `scripts/build_data.py`, advancing `reviewStatus` along the way.

---

## 🗂️ Project structure

```
web/
├─ src/
│  ├─ app/                  # Next.js App Router pages
│  │  ├─ page.jsx           # Home: hero + Interactive Atlas
│  │  ├─ periods/page.jsx   # Period overviews, key terms, themes, figures
│  │  ├─ flashcards/page.jsx
│  │  ├─ frq/page.jsx       # LEQ / DBQ / SAQ
│  │  ├─ quiz/page.jsx      # MCQ quizzes
│  │  ├─ admin/page.jsx     # Admin panel (admin-only)
│  │  ├─ login/page.jsx
│  │  ├─ layout.jsx
│  │  └─ globals.css
│  ├─ components/           # AtlasApp, AtlasMap, FilterPanel, TimelineSlider,
│  │                        # EventDrawer, FigureCard, Navbar, AccessGate
│  ├─ lib/
│  │  ├─ filterEvents.js    # pure filtering logic (unit-tested)
│  │  ├─ auth.jsx           # invite gate + roles (client-side, v1)
│  │  └─ stats.js           # hotspot statistics for the admin panel
│  └─ data/                 # all content (JSON) — single source of truth
│     ├─ events.json        # event records (the atlas dataset)
│     ├─ periods.json       # period meta, overviews, key terms, CB themes
│     ├─ flashcards.json
│     ├─ frq.json
│     ├─ quizzes.json
│     └─ inviteList.json
├─ scripts/
│  ├─ validate-data.mjs     # npm run validate:data
│  └─ build_data.py         # regenerates src/data/*.json from a Python source
├─ __tests__/filterEvents.test.mjs
└─ next.config.mjs          # output: "export"
```

### Data flow (matches the Technical Implementation Guide)

```
events.json → filterEvents.js → AtlasApp state → FilterPanel / TimelineSlider / AtlasMap / EventDrawer
```

`AtlasApp.jsx` owns `from`, `to`, `period`, `query`, `themes`, and `selectedEvent`; `filterEvents` is the single source of truth for combining them.

---

## 📐 Event record schema

Every event in `src/data/events.json` follows the **Content & Data Audit Guide**:

| Field | Standard |
| --- | --- |
| `id` | Stable slug, unique, no spaces |
| `period` | Integer 1–9 |
| `year` | Number (drives timeline filtering) |
| `title` | Short, recognizable title |
| `lat` / `lng` | Coordinates (site-level precision; no false precision) |
| `city` | Human-readable place label |
| `description` | 2–3 factual sentences |
| `apTheme` | Array of CB theme codes (`NAT WXT GEO MIG POL WOR CUL`) |
| `significance` | Why it matters historically |
| `sources` | Source notes |
| `reviewStatus` | `seed` → `checked` → `reviewed` → `final` |

`npm run validate:data` enforces this.

---

## ✏️ Editing content

All content is JSON. You can edit `src/data/*.json` directly and re-run validation:

```bash
# after editing src/data/events.json etc.
npm run validate:data
npm run dev      # see your changes
```

You can also regenerate **all** data files at once from the Python source-of-truth:

```bash
python3 scripts/build_data.py
```

`build_data.py` is where bulk edits to events, periods, flashcards, FRQ prompts, quizzes, and the invite list are most maintainable; it emits the JSON the app reads.

---

## 🔐 Access & roles (v1)

- **Sign-in** is validated against `src/data/inviteList.json` and the session is stored in the browser (`localStorage`).
- Roles: **reader** (read + interact), **contributor** (+ edit/publish content), **admin** (+ manage users, access the admin panel).
- The admin panel shows real **hotspot statistics** (events per period, per theme, content per part of the site, top events by clicks, data-quality review status), the user/invite list, and the permission matrix.

> **Security note:** this first version enforces access **on the client**, which is appropriate for a lightweight classroom tool but is not cryptographically secure. The documented next step is a real backend (Next.js API routes + a database such as Supabase or SQLite) for hardened auth and persistent write-CRUD.

---

## 📚 Attribution & accuracy

- Historical content is **seed data** aligned to the College Board APUSH framework and cross-referenced with Eric Foner, *Give Me Liberty!* (see `source` notes on each event).
- Portraits/bios on the Periods page are fetched live from **Wikipedia**.
- AP and Advanced Placement are trademarks of the College Board. This project is **not affiliated with or endorsed by the College Board.** FRQ prompts are written *in the style of* past exams; always verify against the current CED and released exams before timed practice.
