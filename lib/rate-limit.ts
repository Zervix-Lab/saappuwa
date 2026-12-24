import { connectDB } from "./db";
import { RateLimit } from "@/models/RateLimit";

/**
 * Fixed-window limiter backed by MongoDB (one atomic upsert per call), so it
 * holds across serverless instances. Returns true if the call is allowed.
 *   await rateLimit(`slug:${actor.id}`, 30, 60)   // 30 per minute
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  await connectDB();
  const windowStart = Math.floor(Date.now() / 1000 / windowSec) * windowSec;
  const doc = await RateLimit.findOneAndUpdate(
    { key: `${key}:${windowStart}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((windowStart + windowSec * 2) * 1000) } },
    { upsert: true, new: true, lean: true },
  );
  return (doc?.count ?? 0) <= limit;
}
