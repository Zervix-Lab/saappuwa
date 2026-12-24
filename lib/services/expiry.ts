import type { FilterQuery } from "mongoose";
import { connectDB } from "../db";
import { formatDate } from "../dates";
import { sendEmail } from "../email";
import { renderBilingual } from "../mail-templates";
import { absoluteUrl, displayUrl } from "../site";
import { Payment } from "@/models/Payment";
import { Stall } from "@/models/Stall";
import { User } from "@/models/User";

/**
 * What happens as a seller's paid month runs out (all driven by the daily cron, 00:00 Sri Lanka time):
 *  - 3 days before the end: ONE reminder email ("renew to stay live");
 *  - when the time is over: the shop becomes `expired` (closed to buyers; the account, items, photos and
 *    settings are all kept, the seller can still sign in, and renewing opens it again), and the seller gets
 *    ONE email in that same run, so always within 24 hours of the end date.
 * Each email is sent once per cycle (claimed atomically, so overlapping runs can't double-send), retried on
 * the next run if the email provider failed, and skipped while a renewal is under review.
 */

const DAY = 864e5;
/** Only recently expired shops get the email, so turning this on never mass-mails old closed shops. */
export const EXPIRY_EMAIL_WINDOW_DAYS = 7;
/** How long before the end the reminder goes out. */
export const REMINDER_DAYS = 3;

/** Live shops whose paid time is over become `expired`. A renewal approved meanwhile wins. */
export async function expireDueShops(now = new Date()): Promise<{ count: number; slugs: string[] }> {
  await connectDB();
  const due = await Stall.find({ status: "active", expiresAt: { $lt: now } }, { slug: 1 }).limit(5000).lean();
  if (!due.length) return { count: 0, slugs: [] };
  const res = await Stall.updateMany({ _id: { $in: due.map((s) => s._id) }, status: "active", expiresAt: { $lt: now } }, { $set: { status: "expired" } });
  return { count: res.modifiedCount, slugs: due.map((s) => s.slug) };
}

type ShopInfo = { name: string; slug: string; expiresAt: Date };

/** "Your shop has closed": English + Sinhala in one email. */
export function renderExpiryEmail(shop: ShopInfo) {
  const link = displayUrl(`/${shop.slug}`);
  return renderBilingual(
    "Your Saappuwa shop has closed: renew to open it again · ඔබේ සාප්පුව වැසුණා",
    {
      paras: [
        `The paid month for "${shop.name}" (${link}) ended on ${formatDate(shop.expiresAt, "en")}, so your shop is now closed. Customers see "temporarily closed".`,
        "Nothing is lost: your account, items, photos and settings are all safe. To open your shop again, renew your package.",
      ],
      cta: { label: "Renew my shop", href: absoluteUrl("/dashboard/billing") },
      note: "Pay by online transfer or bank deposit, send us the slip, and your shop goes live within 24 hours after we check it.",
    },
    {
      paras: [
        `"${shop.name}" (${link}) සඳහා ගෙවූ මාසය ${formatDate(shop.expiresAt, "si")} දින අවසන් වුණා, ඒ නිසා ඔබේ සාප්පුව දැන් වැසිලා. ගනුදෙනුකරුවන්ට පේන්නේ "තාවකාලිකව වසා ඇත" කියලා.`,
        "කිසිවක් නැතිවෙලා නැහැ: ඔබේ ගිණුම, භාණ්ඩ, ඡායාරූප, සැකසුම් ඔක්කොම ආරක්ෂිතයි. සාප්පුව ආයෙත් විවෘත කරන්න පැකේජ් එක අලුත් කරන්න.",
      ],
      cta: { label: "සාප්පුව අලුත් කරන්න", href: absoluteUrl("/si/dashboard/billing") },
      note: "ඔන්ලයින් බැංකු මාරුවෙන් හෝ බැංකු තැන්පතුවෙන් ගෙවලා ස්ලිප් එක එවන්න. අපි පරීක්ෂා කළාට පස්සේ පැය 24ක් ඇතුළත ඔබේ සාප්පුව ලයිව් වෙනවා.",
    },
  );
}

/** "Your shop closes in N days": English + Sinhala in one email. */
export function renderReminderEmail(shop: ShopInfo, daysLeft: number) {
  const link = displayUrl(`/${shop.slug}`);
  const en = daysLeft <= 1 ? "tomorrow" : `in ${daysLeft} days`;
  const si = daysLeft <= 1 ? "හෙට" : `දින ${daysLeft}කින්`;
  return renderBilingual(
    `Your Saappuwa shop closes ${en}: renew to stay live · ඔබේ සාප්පුව ${si} වැහෙනවා`,
    {
      paras: [
        `The paid month for "${shop.name}" (${link}) ends on ${formatDate(shop.expiresAt, "en")}.`,
        "Renew now and your shop stays open without a break: paying again adds a new month to your current end date. If you don't, the shop closes that day (your items and settings stay safe).",
      ],
      cta: { label: "Renew my shop", href: absoluteUrl("/dashboard/billing") },
      note: "Pay by online transfer or bank deposit and send us the slip. We check it within 24 hours.",
    },
    {
      paras: [
        `"${shop.name}" (${link}) සඳහා ගෙවූ මාසය ${formatDate(shop.expiresAt, "si")} දින අවසන් වෙනවා.`,
        "දැන්ම අලුත් කළොත් ඔබේ සාප්පුව නොකැඩී විවෘතව තියෙනවා: නැවත ගෙවනවිට වත්මන් අවසන් දිනයට අලුත් මාසයක් එකතු වෙනවා. නැත්නම් ඒ දවසේ සාප්පුව වැහෙනවා (ඔබේ භාණ්ඩ, සැකසුම් ආරක්ෂිතයි).",
      ],
      cta: { label: "සාප්පුව අලුත් කරන්න", href: absoluteUrl("/si/dashboard/billing") },
      note: "ඔන්ලයින් බැංකු මාරුවෙන් හෝ බැංකු තැන්පතුවෙන් ගෙවලා ස්ලිප් එක එවන්න. අපි පැය 24ක් ඇතුළත පරීක්ෂා කරනවා.",
    },
  );
}

type Result = { sent: number; failed: number; skipped: number };

/** Email every recently expired shop's owner, once. */
export async function sendExpiryEmails(now = new Date()): Promise<Result> {
  await connectDB();
  const result: Result = { sent: 0, failed: 0, skipped: 0 };
  // no email yet for THIS expiry (a renewal moves expiresAt forward, so the next expiry is eligible again)
  const eligible: FilterQuery<unknown> = {
    status: "expired",
    expiresAt: { $gte: new Date(now.getTime() - EXPIRY_EMAIL_WINDOW_DAYS * DAY), $lte: now },
    $or: [{ expiryEmailAt: { $exists: false } }, { $expr: { $lt: ["$expiryEmailAt", "$expiresAt"] } }],
  };
  const shops = await Stall.find(eligible, { name: 1, slug: 1, ownerId: 1, expiresAt: 1 }).limit(500).lean();
  for (const s of shops) {
    // they already paid and it's being checked: a "please renew" email would be wrong (they'll be emailed next run if it's rejected)
    if (await Payment.exists({ stallId: s._id, status: "pending" })) {
      result.skipped++;
      continue;
    }
    // claim first, so two overlapping runs can't both send it
    const claimed = await Stall.findOneAndUpdate({ _id: s._id, ...eligible }, { $set: { expiryEmailAt: now } });
    if (!claimed) continue;
    const owner = await User.findById(s.ownerId, { email: 1 }).lean();
    if (!owner?.email || !s.expiresAt) {
      await Stall.updateOne({ _id: s._id }, { $unset: { expiryEmailAt: "" } }); // nothing was sent, so don't mark it as emailed
      result.skipped++;
      continue;
    }
    const ok = await sendEmail({ to: owner.email, ...renderExpiryEmail({ name: s.name, slug: s.slug, expiresAt: s.expiresAt }) });
    if (ok) result.sent++;
    else {
      await Stall.updateOne({ _id: s._id }, { $unset: { expiryEmailAt: "" } }); // try again on the next run
      result.failed++;
    }
  }
  return result;
}

/** Email the owner of every live shop that closes within REMINDER_DAYS, once per month. */
export async function sendReminderEmails(now = new Date()): Promise<Result> {
  await connectDB();
  const result: Result = { sent: 0, failed: 0, skipped: 0 };
  const eligible: FilterQuery<unknown> = {
    status: "active",
    expiresAt: { $gt: now, $lte: new Date(now.getTime() + REMINDER_DAYS * DAY) },
    // remembers WHICH end date it reminded about, so a renewal (new end date) gets a fresh reminder next month
    $or: [{ reminderForExpiry: { $exists: false } }, { $expr: { $ne: ["$reminderForExpiry", "$expiresAt"] } }],
  };
  const shops = await Stall.find(eligible, { name: 1, slug: 1, ownerId: 1, expiresAt: 1 }).limit(500).lean();
  for (const s of shops) {
    if (!s.expiresAt) continue;
    // a renewal is already being checked: no reminder needed
    if (await Payment.exists({ stallId: s._id, status: "pending" })) {
      result.skipped++;
      continue;
    }
    const claimed = await Stall.findOneAndUpdate({ _id: s._id, ...eligible }, { $set: { reminderForExpiry: s.expiresAt } });
    if (!claimed) continue;
    const owner = await User.findById(s.ownerId, { email: 1 }).lean();
    if (!owner?.email) {
      await Stall.updateOne({ _id: s._id }, { $unset: { reminderForExpiry: "" } });
      result.skipped++;
      continue;
    }
    const daysLeft = Math.max(1, Math.ceil((s.expiresAt.getTime() - now.getTime()) / DAY));
    const ok = await sendEmail({ to: owner.email, ...renderReminderEmail({ name: s.name, slug: s.slug, expiresAt: s.expiresAt }, daysLeft) });
    if (ok) result.sent++;
    else {
      await Stall.updateOne({ _id: s._id }, { $unset: { reminderForExpiry: "" } });
      result.failed++;
    }
  }
  return result;
}
