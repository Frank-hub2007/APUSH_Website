#!/usr/bin/env node
// create_admin.mjs — create or promote a user to admin and set their password.
//
//   node scripts/create_admin.mjs <email> <password>
//   npm run create:admin -- <email> <password>
//
// Idempotent: if the email already exists, it is promoted to admin and the
// password is (re)set. Run this on the server (it writes to the SQLite DB).
import bcrypt from "bcryptjs";
import { repo } from "../src/lib/db/index.js";

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error("Usage: node scripts/create_admin.mjs <email> <password>");
  console.error("       npm run create:admin -- you@example.com yourpassword");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const cleanEmail = email.toLowerCase().trim();
let user = repo.userByEmail(cleanEmail);
if (!user) user = repo.createUser({ email: cleanEmail, role: "admin", status: "pending" });
if (user.role !== "admin") repo.setUserRole(user.id, "admin");
repo.setUserPassword(user.id, bcrypt.hashSync(password, 10));

console.log(`\nAdmin ready ✅`);
console.log(`  email: ${cleanEmail}`);
console.log(`  role:  admin`);
console.log(`  Sign in at /login with this email and the password you set.\n`);
