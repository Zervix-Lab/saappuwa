import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { audit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { revalidateStallPages } from "@/lib/revalidate";
import { cleanupOrphanUploads } from "@/lib/services/cleanup";
import { expireDueShops, sendExpiryEmails, sendReminderEmails } from "@/lib/services/expiry";
import { deleteAbandonedSignups } from "@/lib/services/signups";

/**
 * Daily (vercel.json → crons, 00:00 Sri Lanka time), independent jobs:
 *  1. live shops whose paid time is over become `expired` (kept as an inactive account), and their
 *     owners are emailed in the same run: always within 24 hours of the end date (lib/services/expiry.ts);
 *  2. a reminder email 3 days before a live shop's month ends (once per month);
 *  3. sign-ups that never confirmed their email (and have no shop) are removed after a week;
 *  4. orphan-upload cleanup on Cloudinary (lib/services/cleanup.ts).
 * Vercel Cron sends `Authorization: Bearer $CRON_SECRET`; anything else is
 * refused, and without CRON_SECRET nothing runs. `?dryRun=1` reports what the
 * cleanup WOULD delete (expiry still runs; it's always safe).
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

async function expireShops() {
  await connectDB();
  const { count, slugs } = await expireDueShops();
  if (!count) return 0;
  revalidateStallPages(...slugs);
  await audit(null, { action: "stall.expire", targetType: "Stall", targetId: "cron", meta: { count, slugs: slugs.slice(0, 200) } });
  return count;
}

/** Never lets an email problem stop the expiry itself or the cleanup. Failed emails are retried by the next run. */
async function emails() {
  const run = async (name: string, fn: () => Promise<{ sent: number; failed: number; skipped: number }>) => {
    try {
      return await fn();
    } catch (e) {
      console.error(`[cron ${name} emails]`, e);
      return { sent: 0, failed: 0, skipped: 0, error: e instanceof Error ? e.message : String(e) };
    }
  };
  return { expired: await run("expiry", sendExpiryEmails), reminders: await run("reminder", sendReminderEmails) };
}

/** Sign-ups that never confirmed their email (and have no shop) are removed after a week. */
async function removeAbandonedSignups() {
  try {
    const { deleted } = await deleteAbandonedSignups();
    if (deleted) await audit(null, { action: "user.cleanup", targetType: "User", targetId: "cron", meta: { deleted, reason: "email never confirmed, no shop" } });
    return deleted;
  } catch (e) {
    console.error("[cron signups]", e);
    return 0;
  }
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const dryRun = new URL(req.url).searchParams.get("dryRun") === "1";

  const expired = await expireShops(); // first, and never affected by anything below
  const mail = await emails();
  const abandoned = await removeAbandonedSignups();
  let cleanup;
  try {
    cleanup = await cleanupOrphanUploads({ dryRun });
  } catch (e) {
    console.error("[cron cleanup]", e);
    cleanup = { error: e instanceof Error ? e.message : String(e) };
  }
  return NextResponse.json({ expired, emails: mail.expired, reminders: mail.reminders, abandonedSignups: abandoned, cleanup });
}
