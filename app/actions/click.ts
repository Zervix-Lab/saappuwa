"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { connectDB } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { isLive } from "@/lib/services/public";
import { Click } from "@/models/Click";
import { Item } from "@/models/Item";
import { Stall } from "@/models/Stall";

const OBJECT_ID = /^[a-f0-9]{24}$/;

/**
 * Fire-and-forget: the WhatsApp buttons call this as they open wa.me.
 * Public (buyers don't sign in), so it validates everything itself:
 * live shop, item belongs to that shop, and a per-visitor rate limit
 * (hashed IP, never stored raw) so stats can't be spammed.
 */
export async function logClickAction(stallId: unknown, itemId: unknown): Promise<void> {
  try {
    if (typeof stallId !== "string" || !OBJECT_ID.test(stallId)) return;
    if (itemId != null && (typeof itemId !== "string" || !OBJECT_ID.test(itemId))) return;

    const h = await headers();
    const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
    const visitor = createHash("sha256").update(`${ip}|${process.env.AUTH_SECRET ?? ""}`).digest("base64url").slice(0, 16);

    await connectDB();
    const stall = await Stall.findById(stallId, { status: 1, expiresAt: 1 }).lean();
    if (!stall || !isLive(stall)) return;
    if (itemId && !(await Item.exists({ _id: itemId, stallId }))) return;
    if (!(await rateLimit(`click:${visitor}:${stallId}`, 30, 3600))) return;

    await Click.create({ stallId, ...(itemId ? { itemId } : {}) });
  } catch (e) {
    console.error("[click]", e); // never surface to the buyer
  }
}
