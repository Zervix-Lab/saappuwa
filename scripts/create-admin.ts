/**
 * Create an email + password ADMIN (or SUPER ADMIN) account.  npm run create:admin
 *
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='…' ADMIN_NAME="Site admin" npm run create:admin
 *   ADMIN_EMAIL=owner@example.com ADMIN_PASSWORD='…' npm run create:admin -- --super
 *
 * The password comes from the environment, never the command line, so it doesn't land in
 * shell history. The account is created already email-verified (no inbox needed) and the
 * change is written to the audit log (actor = system). It refuses to touch an email that
 * already exists: use `npm run seed:admins` to promote an existing account, and
 * "Forgot password" to change a password. Use a strong password anywhere real.
 */
import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import { hashPassword } from "../lib/password";
import { AuditLog } from "../models/AuditLog";
import { User } from "../models/User";

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = (process.env.ADMIN_NAME ?? "").trim() || (process.argv.includes("--super") ? "Super admin" : "Admin");
  const isSuperAdmin = process.argv.includes("--super");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    console.error("Set ADMIN_EMAIL (a valid email) and ADMIN_PASSWORD (at least 8 characters).");
    process.exitCode = 1;
    return;
  }

  await connectDB();
  if (await User.exists({ email })) {
    console.error(`!  ${email} already exists. Use seed:admins to promote it (and Forgot password to change its password).`);
    process.exitCode = 1;
    return;
  }
  const user = await User.create({ name, email, role: "admin", isSuperAdmin, emailVerified: new Date(), passwordHash: await hashPassword(password) });
  await AuditLog.create({
    actorId: null,
    action: isSuperAdmin ? "admin.promote_super" : "admin.promote",
    targetType: "User",
    targetId: String(user._id),
    meta: { email, via: "scripts/create-admin" },
  });
  console.log(`✓  ${email}: created as ${isSuperAdmin ? "SUPER ADMIN" : "admin"} (email/password, email already verified)`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
