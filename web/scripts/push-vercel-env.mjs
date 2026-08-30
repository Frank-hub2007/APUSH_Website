#!/usr/bin/env node
/**
 * Push required env vars from .env.local to the linked Vercel project.
 *
 * Prerequisites (run once):
 *   cd web && npx vercel login && npx vercel link
 *
 * Then:
 *   node scripts/push-vercel-env.mjs
 *   npx vercel --prod          # redeploy so vars apply
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const envPath = join(here, "..", ".env.local");

const REQUIRED = [
  "DATABASE_URL",
  "AUTH_SECRET",
  "BOOTSTRAP_ADMIN_USERNAME",
  "BOOTSTRAP_ADMIN_PASSWORD",
];

const OPTIONAL = ["BOOTSTRAP_ADMIN_EMAIL"];

function loadEnv(path) {
  if (!existsSync(path)) {
    console.error("Missing .env.local — copy .env.example and fill in values.");
    process.exit(1);
  }
  const out = {};
  for (const line of readFileSync(path, "utf-8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

function vercel(args, input) {
  const r = spawnSync("npx", ["vercel", ...args], {
    input,
    encoding: "utf-8",
    cwd: join(here, ".."),
  });
  if (r.status !== 0) {
    console.error(r.stdout || r.stderr || "vercel command failed");
    return false;
  }
  return true;
}

const env = loadEnv(envPath);
const missing = REQUIRED.filter((k) => !env[k]);
if (missing.length) {
  console.error("Missing in .env.local:", missing.join(", "));
  process.exit(1);
}

// Ensure project is linked
if (!existsSync(join(here, "..", ".vercel", "project.json"))) {
  console.error("Run: npx vercel link   (in web/) and select apush-website-izjf");
  process.exit(1);
}

const targets = ["production", "preview", "development"];

for (const key of [...REQUIRED, ...OPTIONAL]) {
  if (!env[key]) continue;
  console.log(`Setting ${key} on Vercel...`);
  for (const target of targets) {
    vercel(["env", "rm", key, target, "--yes"]);
    const ok = vercel(["env", "add", key, target], env[key] + "\n");
    if (!ok) {
      console.error(`Failed to set ${key} for ${target}`);
      process.exit(1);
    }
  }
}

console.log("\nDone. Redeploy for changes to apply:");
console.log("  npx vercel --prod");
