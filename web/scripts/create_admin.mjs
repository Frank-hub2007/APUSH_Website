#!/usr/bin/env node
// create_admin.mjs — create or promote a user to admin and set their password.
//
//   node scripts/create_admin.mjs <username-or-email> <password>
//   npm run create:admin -- <username-or-email> <password>
//
// The identifier may be a username (no '@') or an email. Idempotent: if the
// account already exists it is promoted to admin and the password is (re)set.
// Run this on the server (it writes to the SQLite DB).
import bcrypt from "bcryptjs";
import { repo } from "../src/lib/db/index.js";

const [identifier, password] = process.argv.slice(2);

if (!identifier || !password) {
  console.error("Usage: node scripts/create_admin.mjs <username-or-email> <password>");
  console.error("       npm run create:admin -- admin ChangeMeBeforeDeploy");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const isEmail = identifier.includes("@");
const email = isEmail ? identifier.toLowerCase().trim() : null;
const username = isEmail ? null : identifier.trim();

let user = (email && repo.userByEmail(email)) || (username && repo.userByUsername(username));
if (!user) {
  user = repo.createUser({ email, username, role: "admin", status: "pending" });
}
if (user.role !== "admin") repo.setUserRole(user.id, "admin");
repo.setUserPassword(user.id, bcrypt.hashSync(password, 10));

const display = user.username || user.email || email || username;
console.log(`\nAdmin ready ✅`);
console.log(`  ${user.username ? "username" : "email"}: ${display}`);
console.log(`  role:  admin`);
console.log(`  Sign in at /login with this identifier and the password you set.\n`);
