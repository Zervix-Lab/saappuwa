/**
 * Promote users to admin by email.  npm run seed:admins
 *
 *   SUPER_ADMIN_EMAIL=owner@example.com        → role "admin" + isSuperAdmin
 *   ADMIN_EMAILS=a@example.com,b@example.com   → role "admin"
 *
 * There is deliberately no UI to create admins. A person must sign in with
 * Google once first (that creates their user record), then run this script.
 * Pass --demote-others to turn any admin NOT listed back into a seller.
 * Every change is written to the audit log (actor = system).
 */
import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import { AuditLog } from "../models/AuditLog";
import { User } from "../models/User";

const parse = (v?: string) =>
  (v ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const byEmail = (email: string) => ({ email: new RegExp(`^${escape(email)}$`, "i") });

async function promote(email: string, isSuperAdmin: boolean) {
  const before = await User.findOne(byEmail(email)).lean();
  if (!before) {
    console.warn(`!  ${email}: no user yet. Ask them to sign in with Google once, then run this again.`);
    return;
  }
  if (before.role === "admin" && Boolean(before.isSuperAdmin) === isSuperAdmin) {
    console.log(`=  ${email}: already ${isSuperAdmin ? "super admin" : "admin"}`);
    return;
  }
  await User.updateOne({ _id: before._id }, { $set: { role: "admin", isSuperAdmin } });
  await AuditLog.create({
    actorId: null,
    action: isSuperAdmin ? "admin.promote_super" : "admin.promote",
    targetType: "User",
    targetId: String(before._id),
    meta: { email, via: "scripts/seed-admins", from: { role: before.role, isSuperAdmin: !!before.isSuperAdmin } },
  });
  console.log(`✓  ${email}: now ${isSuperAdmin ? "SUPER ADMIN" : "admin"}`);
}

async function main() {
  const superEmail = parse(process.env.SUPER_ADMIN_EMAIL)[0];
  const adminEmails = parse(process.env.ADMIN_EMAILS).filter((e) => e !== superEmail);
  if (!superEmail && adminEmails.length === 0) {
    console.error("Set SUPER_ADMIN_EMAIL and/or ADMIN_EMAILS (see .env.example).");
    process.exitCode = 1;
    return;
  }

  await connectDB();
  if (superEmail) await promote(superEmail, true);
  for (const email of adminEmails) await promote(email, false);

  if (process.argv.includes("--demote-others")) {
    const keep = [superEmail, ...adminEmails].filter(Boolean) as string[];
    const others = await User.find({ role: "admin", email: { $nin: keep } }).lean();
    for (const u of others) {
      await User.updateOne({ _id: u._id }, { $set: { role: "seller", isSuperAdmin: false } });
      await AuditLog.create({
        actorId: null,
        action: "admin.demote",
        targetType: "User",
        targetId: String(u._id),
        meta: { email: u.email, via: "scripts/seed-admins --demote-others" },
      });
      console.log(`↓  ${u.email}: demoted to seller`);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
