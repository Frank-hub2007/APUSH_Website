# Deployment & Installation Guide — APUSH Interactive Atlas

The Atlas is a **server-backed Next.js app** backed by **PostgreSQL** (via `pg`).
It runs as a Node server and needs a Postgres database. This works on any host
that runs Node + a reachable Postgres — including **Vercel** (with Vercel
Postgres / Neon).

> Short version (local dev):
> ```bash
> docker run -d --name apush-pg -p 5432:5432 -e POSTGRES_DB=apush -e POSTGRES_PASSWORD=postgres postgres:16
> cd web
> cp .env.example .env.local     # set DATABASE_URL, AUTH_SECRET, admin password
> npm install
> npm run seed                   # create schema + load content + default admin
> npm run dev                    # http://localhost:3000
> ```

All commands below run from the **`web/`** directory.

---

## 0. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| **Node.js** | 18.17+ (20/22 LTS recommended) | `node -v` |
| **npm** | 9+ (comes with Node) | `npm -v` |
| **PostgreSQL** | 12+ (local, or managed) | a connection string |
| Python 3 | only to regenerate/enrich the seed data | `python3 -V` |
| Git | for cloning / deploying from a repo | `git -v` |

You do **not** need Docker or an external database for local dev — a local
Postgres (or a free cloud DB) is enough. Docker is only used below as the
quickest way to get a local Postgres.

---

## 1. Get the code

```bash
git clone <your-repo-url> apush-atlas
cd apush-atlas/web
```

---

## 2. Configure environment

```bash
cp .env.example .env.local
```

Edit **`.env.local`** (it is gitignored — never commit real secrets):

| Var | Purpose |
| --- | --- |
| `DATABASE_URL` | **Postgres connection string. Required.** On serverless, use the **pooled** URL (PgBouncer/Supavisor/Neon pooler). |
| `AUTH_SECRET` | Signs session JWTs. Generate: `openssl rand -base64 48`. |
| `BOOTSTRAP_ADMIN_USERNAME` | Default admin username created by seed (default `admin`). |
| `BOOTSTRAP_ADMIN_PASSWORD` | Default admin password (default `ChangeMeBeforeDeploy` — **change before any real deploy**). |

---

## 3. Provision Postgres

Pick one:

- **Local Docker:** `docker run -d --name apush-pg -p 5432:5432 -e POSTGRES_DB=apush -e POSTGRES_PASSWORD=postgres postgres:16` → `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/apush`
- **Neon / Supabase / Vercel Postgres (free tier):** create a project, copy the **pooled** connection string into `DATABASE_URL` (include `?sslmode=require` if the provider requires SSL).

---

## 4. Install, seed, run

```bash
npm install
npm run seed      # idempotent: creates schema, loads content, seeds default admin
npm run dev       # http://localhost:3000
```

`npm run seed` reloads content tables from `src/data/*.json` each run but
**upserts users** (existing passwords/statuses are preserved). It is safe to
re-run after editing content.

### Sign in (invite-only, self-sign-up)

Open the site. First-time visitors are routed to **/signup**. Sign in with the
seeded admin to manage users/content:

> **Username:** `admin`  ·  **Password:** `ChangeMeBeforeDeploy`

Anyone can self-sign-up as a read-only **visitor**; admins manage content and
users from **/admin**.

---

## 5. Verify (run before every deploy)

```bash
npm run validate:data   # data schema (0 errors expected)
npm run test:filters    # atlas filtering unit tests (10 passing)
npm run build           # production build (does NOT need DATABASE_URL)
```

The build does **not** connect to the database (the connection pool is created
lazily on the first query), so it's safe on CI/Vercel before runtime env is
wired.

---

## 6. Deploy

### Option A — Vercel (recommended for cloud)

The app is Vercel-ready: server mode (no `output: "export"`), `pg` (pure JS,
no native modules), stateless JWT auth, Edge middleware, and a small connection
pool.

1. Push the repo to GitHub and **Import** it in Vercel. Set **Root Directory** to `web`.
2. Create a **Postgres** database: Vercel **Storage → Postgres (Neon)**, or attach a
   Neon/Supabase project. Copy the **pooled** connection string.
3. Set the project **Environment Variables**:
   - `DATABASE_URL` = the pooled Postgres URL (with `?sslmode=require` if needed)
   - `AUTH_SECRET` = `openssl rand -base64 48`
   - `BOOTSTRAP_ADMIN_USERNAME` (e.g. `admin`), `BOOTSTRAP_ADMIN_PASSWORD`
     (**change from the default**)
4. **Deploy.** Vercel runs `npm install && npm run build`. (Build doesn't need the DB.)
5. **Seed once** against the Vercel DB. Easiest: run `npm run seed` locally with
   `DATABASE_URL` pointed at the **same** Neon/Vercel Postgres connection string.
   (Vercel doesn't run `seed` automatically.) After seeding, the admin can sign in.

> Tip: keep the connection pool small (the app sets `max: 5`) and use the
> **pooled** (`-pooler`) connection string so each serverless instance shares the
> PgBouncer/Supavisor pool. The stats feature writes one row per page view / event
> open — fine functionally, but it consumes DB writes at scale (you can batch later).

### Option B — Self-host (VPS / local server)

Run a long-lived Node process against any managed or self-hosted Postgres:

```bash
npm run build
PORT=3000 npm run start        # DATABASE_URL + AUTH_SECRET set in the environment
```

Keep it alive with a process manager and put it behind nginx/Caddy for HTTPS:

```bash
npm i -g pm2
PORT=3000 pm2 start "npm run start" --name apush-atlas
pm2 save && pm2 startup
```

### Option C — Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

Run it with `DATABASE_URL` (and `AUTH_SECRET`, `BOOTSTRAP_ADMIN_*`) pointing at a
Postgres reachable from the container, then seed once (`docker exec -it <c> npm run seed`).

---

## 7. Backups

With Postgres, backups are managed by your DB provider (Neon/Supabase/Vercel
take automatic backups / point-in-time restore). For a self-hosted DB, use
`pg_dump`:

```bash
pg_dump "$DATABASE_URL" -F c -f apush-$(date +%F).dump
```

Content is also reproducible from the JSON in `src/data/` via `npm run seed`, so
the JSON is your disaster-recovery source for content (users/passwords/stats are
DB-only — back those up separately).

---

## 8. Post-deploy checklist

- [ ] Unsigned visit redirects to `/login` → first-time forwards to `/signup`
- [ ] Sign up `testuser` → auto-login → atlas (map, timeline, period filter, search, event cards work)
- [ ] As visitor: `/admin` & `/stats` redirect away; can't POST content
- [ ] Sign out → log back in by username and by email
- [ ] Admin (`admin` / your password): `/admin` Users + Content editor + `/stats` work
- [ ] Theme switcher + display name (`/account`) work

---

## 9. Update content & redeploy

Three ways (see `CONTRIBUTING.md`):

1. **Admin UI** (`/admin → Content editor`) — edits the running DB; no redeploy.
2. **Python source** — `scripts/build_data.py` + `scripts/extract_terms.py`, then:
   ```bash
   npm run validate:data
   npm run seed          # DATABASE_URL pointed at the target DB
   ```
3. **Direct JSON** in `src/data/*.json`, then `validate:data && npm run seed`.

Redeploy after code changes (`npm run build` on the host / push to Vercel).
Content edits via the admin UI take effect immediately.

---

## 10. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `DATABASE_URL is not set` | set `DATABASE_URL` in `.env.local` (dev) or the host's env vars (prod). |
| Seed/build fails to connect | use the **pooled** URL; check SSL (`?sslmode=require`); check the DB allows your IP. |
| `next` security warning (Vercel) | this app pins `next@14.2.35` (patched). If Vercel still warns, the advisory may require Next 15 — a larger upgrade. |
| Deploy works but data is empty | you skipped `npm run seed` against the deployed DB — seed it (point local `DATABASE_URL` at the same DB and run `npm run seed`). |
| Sign-ups / edits don't persist | the DB is reachable & writable; on serverless, confirm you're using the real Postgres URL, not a stale one. |
| Port already in use | set `PORT=3137` (or another) for `npm run start` / `npm run dev`. |

---

## Quick reference — commands

```bash
cp .env.example .env.local    # configure DATABASE_URL + secrets (once)
npm install                   # install deps
npm run seed                  # create schema + load content + default admin
npm run dev                   # local dev server (localhost:3000)
npm run validate:data         # validate data schema
npm run test:filters          # unit tests
npm run build                 # production build (no DB needed)
npm run start                 # run the production server ($PORT or 3000)
npm run create:admin -- <user-or-email> <password>   # add an admin
npm run lint                  # lint
```
