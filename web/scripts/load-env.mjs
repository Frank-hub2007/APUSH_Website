// scripts/load-env.mjs — load web/.env.local into process.env for plain-node
// scripts (`npm run seed`, `npm run create:admin`) so they see the same values
// Next.js uses. Real environment variables always win (we only set unset keys).
// Not needed for `next dev`/`next build`/`next start` (Next loads it itself).
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const envPath = join(here, "..", ".env.local");

if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf-8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const [, key, raw] = m;
    if (process.env[key] === undefined) {
      process.env[key] = raw.trim().replace(/^["']|["']$/g, "");
    }
  }
}
