import { Types } from "mongoose";
import { connectDB, getMongoClient } from "../db";
import { EmailOtp } from "@/models/EmailOtp";
import { Stall } from "@/models/Stall";
import { User } from "@/models/User";

/** A password sign-up that never confirmed its email is removed after this long. */
export const ABANDONED_AFTER_DAYS = 7;

/**
 * Daily housekeeping: remove sign-ups that were never finished. Only an email+password account that
 *  - never confirmed its email, and
 *  - has no shop (it can't have one: shop setup needs a confirmed email), and
 *  - is older than ABANDONED_AFTER_DAYS (an ObjectId carries its creation time)
 * is deleted, together with its sessions and pending codes. Google accounts, confirmed accounts and
 * admins are never touched. Returns how many were removed.
 */
export async function deleteAbandonedSignups(now = new Date()): Promise<{ deleted: number }> {
  await connectDB();
  const cutoff = Types.ObjectId.createFromTime(Math.floor((now.getTime() - ABANDONED_AFTER_DAYS * 864e5) / 1000));
  const old = await User.find(
    { passwordHash: { $type: "string" }, emailVerified: { $not: { $type: "date" } }, role: { $ne: "admin" }, _id: { $lt: cutoff } },
    { email: 1 },
  )
    .limit(500)
    .lean();
  if (!old.length) return { deleted: 0 };
  const withShop = new Set((await Stall.distinct("ownerId", { ownerId: { $in: old.map((u) => u._id) } })).map(String));
  const doomed = old.filter((u) => !withShop.has(String(u._id)));
  if (!doomed.length) return { deleted: 0 };
  const ids = doomed.map((u) => u._id);
  // re-check the conditions in the delete itself: someone may have confirmed their email a moment ago
  const res = await User.deleteMany({ _id: { $in: ids }, passwordHash: { $type: "string" }, emailVerified: { $not: { $type: "date" } } });
  await (await getMongoClient()).db().collection("sessions").deleteMany({ userId: { $in: ids } });
  await EmailOtp.deleteMany({ email: { $in: doomed.map((u) => u.email) } });
  return { deleted: res.deletedCount };
}
