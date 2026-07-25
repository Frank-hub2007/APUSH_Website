# Deployment & Installation Guide — APUSH Interactive Atlas

The Atlas is now a **server-backed Next.js app**: it uses a SQLite database,
JWT session cookies, and live admin CRUD/analytics. That means it runs as a
Node server (not a folder of static files), and you deploy it to a host that
runs Node and has a persistent filesystem for the database.

> Short version (local dev):
> ```bash
> cd web
> cp .env.example .env.local     # then edit .env.local
> npm install
> npm run seed                   # create the SQLite DB + bootstrap admin
> npm run dev                    # http://localhost:3000
> ```

---

## 0. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| **Node.js** | 18.17+ (20 LTS or 22 LTS recommended) | `node -v` |
| **npm** | 9+ (comes with Node) | `npm -v` |
| Python 3 | only to regenerate/enrich the seed data | `python3 -V` |
| Git | for cloning / deploying from a repo | `git -v` |

You do **not** need Docker or an external database — SQLite is bundled. (For
serverless hosts like Vercel, see [Option D](#option-d--serverless-vercel--etc) —
you'll swap to Postgres there because serverless has no persistent filesystem.)

All commands below run from the **`web/`** directory.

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
| `AUTH_SECRET` | Secret used to sign session JWTs. **Generate a strong value:** `openssl rand -base64 48` |
| `BOOTSTRAP_ADMIN_EMAIL` | Email that becomes the first admin on seed (default `teacher@apush.edu`). |
| `BOOTSTRAP_ADMIN_PASSWORD` | **Dev only.** If set, the bootstrap admin gets this password immediately so you can sign in without the claim-invite flow. **Unset in production.** |
| `DB_PATH` | SQLite file path. Default `<repo>/.data/apush.db`. In production, point this at a file on a **persistent volume**. |

---

## 3. Install, seed, and run

```bash
npm install
npm run seed      # creates the DB, loads all content, creates the bootstrap admin
npm run dev       # http://localhost:3000
```

### Sign in (invite-only)

The site is **invite-only**: every visitor must sign in. Open **/login**:

- If you set `BOOTSTRAP_ADMIN_PASSWORD`, sign in with the bootstrap admin email + that password.
- Otherwise choose **Claim invite**, enter the bootstrap admin email, and set a password.

The bootstrap user has role **admin** and can invite others from **/admin → Users**.
New invites choose their own password via the same Claim-invite flow.

> Demo accounts seeded by default: `teacher@apush.edu` (admin), `student@apush.edu`
> and `demo@apush.edu` (guests). Change these in production.

---

## 4. Verify (run before every deploy)

```bash
npm run validate:data   # data schema (0 errors expected)
npm run test:filters    # atlas filtering unit tests (10 passing)
npm run build           # production build (Node server mode)
```

Expected:

- `validate:data` → `data validation passed ✅`
- `test:filters` → `ℹ pass 10  ℹ fail 0`
- `build` → `✓ Compiled successfully` and a route table with `ƒ (Dynamic)` API routes and `ƒ Middleware`

If any fail, fix it before deploying — never deploy a red build.

---

## 5. Build & run the production server

```bash
npm run build
npm run start                 # serves on http://localhost:3000 (or $PORT)
```

`PORT=3137 npm run start` runs it on a custom port. The build is a Node app
(no `out/` folder — that was the old static-export mode).

---

## 6. Deploy

Pick a host that (a) runs Node and (b) gives a **persistent filesystem** so the
SQLite database survives restarts.

### Option A — Local server / LAN (simplest)

```bash
npm run build
PORT=3000 npm run start
```

Run it under a process manager so it restarts on reboot/crash:

```bash
# pm2
npm i -g pm2
PORT=3000 pm2 start "npm run start" --name apush-atlas
pm2 save && pm2 startup      # follow the printed instruction

# or systemd (Linux): create a unit that runs `npm run start` as the web user
```

Put it behind nginx/Caddy for HTTPS and a domain. Back up the SQLite file at
`$DB_PATH` regularly (see [Backups](#backups)).

### Option B — Render / Railway / Fly.io (with a persistent disk)

These hosts run a Node service and let you attach a **persistent disk** for the
SQLite file.

1. Push the repo to GitHub.
2. Create a **Web Service**:
   - **Build command:** `npm install && npm run build`
   - **Start command:** `npm run start` (set `PORT` — these hosts inject it)
   - **Health check:** `/api/session`
3. Attach a **persistent disk** and set `DB_PATH` to a path on that disk
   (e.g. `/data/apush.db`).
4. Set environment variables: `AUTH_SECRET` (generate), `BOOTSTRAP_ADMIN_EMAIL`,
   `NODE_ENV=production`. Leave `BOOTSTRAP_ADMIN_PASSWORD` **unset**.
5. After the first deploy, run the seed **once**. Either add a one-off
   `npm run seed` to the build command temporarily, or use the host's shell/SSH
   to run it. (Re-running seed only reloads content; it preserves existing
   users/passwords.)

### Option C — Docker (portable)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev=false
COPY . .
RUN npm run build
ENV DB_PATH=/data/apush.db
EXPOSE 3000
CMD ["npm", "start"]
```

Mount a volume at `/data` so the SQLite DB persists:

```bash
docker build -t apush-atlas .
docker volume create apush-data
docker run -p 3000:3000 -v apush-data:/data \
  -e AUTH_SECRET=$(openssl rand -base64 48) \
  -e BOOTSTRAP_ADMIN_EMAIL=teacher@apush.edu \
  apush-atlas
# then one-time: docker exec -it <container> npm run seed
```

### Option D — Serverless (Vercel, etc.) → swap to Postgres

Serverless functions have **no persistent filesystem**, so SQLite-on-disk will
not work. Use Postgres instead. The app isolates all database access behind
`src/lib/db/index.js` (the repository), so the swap is one file:

1. Provision Postgres (Vercel Postgres, Neon, Supabase).
2. Replace `better-sqlite3` with a Postgres driver (`pg`) in
   `src/lib/db/index.js` and translate the prepared statements.
3. Set `DATABASE_URL` and point the repository at it.
4. Run the seed against Postgres (adapt `scripts/seed.mjs` to the new driver).

This is the only path that requires code changes; Options A–C work as-is.

---

## 7. Backups

The database is a single file at `$DB_PATH` (default `web/.data/apush.db`, plus
its `-wal`/`-shm` sidecars in WAL mode). Back it up by copying the file:

```bash
cp $DB_PATH /backups/apush-$(date +%F).db
```

For a consistent backup under load, use the SQLite backup API or briefly stop
the server first. Content is also reproducible from the JSON in `src/data/`
via `npm run seed`, so the JSON is your disaster-recovery source of truth for
content (users/passwords/stats are DB-only — back those up separately).

---

## 8. Post-deploy checklist

Open the deployed URL and confirm:

- [ ] Unsigned visit redirects to `/login` (invite-only enforced)
- [ ] Claim-invite flow sets a password and signs in
- [ ] Home atlas loads with markers; searching shows the results list + opens an explanation
- [ ] `/periods`, `/flashcards`, `/quiz`, `/frq` load with the enriched content (50+ cards/period, 30 MCQ/period)
- [ ] Theme switcher (top-right) changes the palette and persists on reload
- [ ] As admin: `/admin` opens (invite users, edit content) and `/stats` shows analytics
- [ ] As guest: `/admin` and `/stats` are blocked; content/quizzes work

---

## 9. Update content & redeploy

Three ways to add or change content (see `CONTRIBUTING.md` for detail):

1. **Admin UI** (`/admin → Content editor`) — edits the running DB; no redeploy.
2. **Python source** — edit `scripts/build_data.py` (events/frq/quizzes) and/or
   `scripts/mcq_bank.py` (MCQs), then regenerate and re-seed:
   ```bash
   python3 scripts/build_data.py
   python3 scripts/extract_terms.py   # flashcards/terms/periods.keyTerms
   npm run validate:data
   npm run seed                        # reloads content (users preserved)
   ```
3. **Direct JSON** — edit `src/data/*.json`, then `npm run validate:data && npm run seed`.

Redeploy the server after a code change (`npm run build` + restart). Content
edits made via the admin UI take effect immediately with no redeploy.

---

## 10. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `npm install` fails (network) | Retry, or `npm install --prefer-offline --no-audit --no-fund` |
| `SQLITE_BUSY` during `next build` | the DB is opened eagerly somewhere — it must be lazy (`getDb()` in `src/lib/db/index.js`). Don't import the DB from middleware (Edge) or client components. |
| Build error: native `better-sqlite3` | ensure `experimental.serverComponentsExternalPackages: ["better-sqlite3"]` in `next.config.mjs` (it is). Node 18.17+ required. |
| Database resets on redeploy | you're on a host without a persistent disk — attach one, or use Postgres (Option D). |
| Can't sign in | claim the bootstrap admin invite at `/login`, or set `BOOTSTRAP_ADMIN_PASSWORD` locally. |
| Lost admin access | set `BOOTSTRAP_ADMIN_EMAIL` to a known email and `npm run seed` — it guarantees that user the admin role. |
| Blank map | the tile CDN is blocked on your network; markers still render. |
| Portraits/period images missing | Wikipedia REST API is blocked on your network; UIs fall back gracefully. |
| `next` security advisory | upgrade within `14.2.x`: `npm install next@14.2.35`, then rebuild. |

---

## Quick reference — commands

```bash
cp .env.example .env.local    # configure secrets (once)
npm install                   # install deps
npm run seed                  # create/migrate DB + load content + bootstrap admin
npm run dev                   # local dev server (localhost:3000)
npm run validate:data         # validate data schema
npm run test:filters          # unit tests
npm run build                 # production build (Node server)
npm run start                 # run the production server ($PORT or 3000)
npm run lint                  # lint
```
