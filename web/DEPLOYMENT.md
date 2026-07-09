# Deployment & Installation Guide — APUSH Interactive Atlas

Step-by-step instructions to **install locally, verify, build, and deploy** the
APUSH Interactive Atlas. The app is a static export (no server, no database),
so it can be hosted almost anywhere.

> Short version (if you just want to run it):
> ```bash
> cd web
> npm install
> npm run dev          # http://localhost:3000
> ```

---

## 0. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| **Node.js** | 18.17+ (20 LTS recommended) | `node -v` |
| **npm** | 9+ (comes with Node) | `npm -v` |
| Python 3 | only if you want to regenerate the JSON data | `python3 -V` |
| Git | for cloning / deploying from a repo | `git -v` |

You do **not** need Docker, a database, or any API keys.

---

## 1. Get the code

If you received a folder, just `cd` into it. From a Git repository:

```bash
git clone <your-repo-url> apush-atlas
cd apush-atlas/web
```

All commands below run from the **`web/`** directory.

---

## 2. Install dependencies

```bash
npm install
```

This installs Next.js, React, Tailwind, and Leaflet (~100 packages).

> **If the npm registry is flaky** (`EIDLETIMEOUT` / `ECONNRESET`), retry, or
> install from cache with `npm install --prefer-offline --no-audit --no-fund`.

> **Security note:** the project pins `next@14.2.5`, which has an advisory. When
> your network is healthy, upgrade with `npm install next@14.2.35` (or the
> latest `14.2.x`) and re-run the checks in step 4.

---

## 3. Run the dev server

```bash
npm run dev
```

Open **<http://localhost:3000>**. The site hot-reloads as you edit.

### Sign in (invite-only)

Click **Sign in** (top right) and use one of the seeded invites:

| Email | Role |
| --- | --- |
| `teacher@apush.edu` | admin (full access + admin panel) |
| `contributor@apush.edu` | contributor |
| `student@apush.edu` | reader |
| `demo@apush.edu` | reader |

Learning content (atlas, periods, flashcards, FRQ, quizzes) is viewable
without signing in by default; the admin panel is admin-only.

---

## 4. Verify (run before every deploy)

These four commands confirm the code and data are correct:

```bash
npm run validate:data   # 1. check every data record's schema (0 errors expected)
npm run test:filters    # 2. unit tests for the atlas filtering (10 passing)
npm run build           # 3. production build -> generates ./out (see step 5)
npm run lint            # 4. (optional) lint
```

Expected output:

- `validate:data` → `data validation passed ✅`
- `test:filters` → `ℹ pass 10  ℹ fail 0`
- `build` → `✓ Generating static pages (10/10)` and a route table

If any of these fails, fix it before deploying — do not deploy a red build.

---

## 5. Build the production site

```bash
npm run build
```

This creates a fully static site in **`web/out/`** (configured via
`output: "export"` in `next.config.mjs`). That folder is your deployable
artifact — pure HTML/CSS/JS that any static host can serve.

Preview the built site locally:

```bash
npx serve out          # then open the printed URL
# or:
python3 -m http.server --directory out 8000
```

---

## 6. Deploy (pick one)

All options serve the same `out/` folder. Pick whichever you prefer.

### Option A — Vercel (recommended, easiest)

**Via dashboard:**
1. Push the repo to GitHub/GitLab/Bitbucket.
2. Go to <https://vercel.com/new> and import the repo.
3. Set **Root Directory** to `web`.
4. Framework preset: **Next.js**. Build command and output are auto-detected
   (`npm run build`, output `out`). No environment variables needed.
5. Click **Deploy**.

**Via CLI:**
```bash
npm i -g vercel
vercel            # follow the prompts (confirm it is the web/ project)
vercel --prod     # promote to production
```

### Option B — Netlify

1. Push the repo to a Git host.
2. <https://app.netlify.com/start> → connect the repo.
3. Settings:
   - **Base directory:** `web`
   - **Build command:** `npm run build`
   - **Publish directory:** `out`
4. Deploy.

CLI alternative: `npm i -g netlify-cli && netlify deploy --build --prod`.

### Option C — Cloudflare Pages

1. <https://dash.cloudflare.com> → **Workers & Pages → Create → Pages → Connect to Git**.
2. Settings:
   - **Build output directory:** `out`
   - **Build command:** `npm run build`
   - **Root directory:** `web`
3. Save and deploy.

### Option D — GitHub Pages

GitHub Pages serves project sites at `https://<user>.github.io/<repo>/`, so you
must tell Next to build with that sub-path.

**Step 1 — add a base path** (only for project pages; skip for a custom domain
or `<user>.github.io` root repo). Edit `next.config.mjs`:

```js
const repo = "your-repo-name"; // <-- change this

const nextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: process.env.NODE_ENV === "production" ? `/${repo}` : "",
  assetPrefix: process.env.NODE_ENV === "production" ? `/${repo}/` : undefined,
  images: { unoptimized: true },
};
```

**Step 2 — build** (`npm run build`) and push the `out/` contents to the
`gh-pages` branch (or use an action). The easiest way:

```bash
npm run build
npx gh-pages -d out -t true   # publishes out/ to the gh-pages branch
```

Then enable **Settings → Pages → Source: branch `gh-pages` / root**.

> If your figures/portraits or map tiles are blocked, your network or the host
> may be restricting external requests — they load from Wikipedia and CARTO/OSM.

---

## 7. Post-deploy checklist

Open the deployed URL and confirm:

- [ ] Home page loads with the hero and the map (markers visible)
- [ ] Drag the timeline — the set of markers changes
- [ ] Click a **Period** button and type in **Search** — results combine correctly
- [ ] Click a marker — an event card opens with period, year, location, description, themes, significance, and source status
- [ ] `/periods`, `/flashcards`, `/frq`, `/quiz` all load and work
- [ ] `/login` → sign in as `teacher@apush.edu` → `/admin` opens with hotspot stats

If the map is blank but the rest works, the tile server is being blocked by
your network — the markers still render; switch networks or use a different
tile URL in `src/components/AtlasMap.jsx`.

---

## 8. Update content & redeploy

All content is JSON in `src/data/`. Two ways to edit:

**Edit JSON directly**, then re-validate and redeploy:
```bash
# edit src/data/events.json (etc.)
npm run validate:data
```

**Or regenerate everything** from the Python source-of-truth, then redeploy:
```bash
python3 scripts/build_data.py
npm run validate:data
```

Then rebuild and deploy:
```bash
npm run build
# redeploy (Vercel/Netlify/CF auto-redeploy on git push; for Pages re-run the gh-pages step)
```

---

## 9. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `npm install` fails (network) | Retry, or `npm install --prefer-offline --no-audit --no-fund` |
| Build error on `/admin` at prerender | ensure `src/components/AccessGate.jsx` returns a loading state until auth `ready` (it does) |
| Blank map | tile CDN blocked on your network; markers still show. Use another network or swap the tile URL in `src/components/AtlasMap.jsx` |
| 404 on GitHub Pages | you forgot the `basePath`/`assetPrefix` in step 6D |
| Can't sign in | use a seeded email from `src/data/inviteList.json`; to add users, edit that file and redeploy |
| Portraits/figures don't load | Wikipedia API is blocked on your network; cards fall back to a monogram automatically |
| `next` security warning | upgrade: `npm install next@14.2.35`, then rebuild |

---

## Quick reference — commands

```bash
npm install                # install deps
npm run dev                # local dev server (localhost:3000)
npm run validate:data      # validate data schema
npm run test:filters       # unit tests
npm run build              # production static build -> ./out
npm run lint               # lint
npm run start              # serve a (non-exported) production build — not used with output:export
```

That's it — once `npm run build` succeeds and `out/` exists, you're ready to deploy anywhere static.
