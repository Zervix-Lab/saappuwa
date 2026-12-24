import { Types } from "mongoose";
import { connectDB } from "../db";
import { Click } from "@/models/Click";
import { Item } from "@/models/Item";

export const STAT_RANGES = [7, 30] as const;
export type StatRange = (typeof STAT_RANGES)[number];

const DAY = 864e5;
const LK_OFFSET = 5.5 * 36e5; // Sri Lanka is UTC+05:30 all year (no DST)

/** Start (as a UTC instant) of the Sri Lankan calendar day `back` days before today. */
function lkDayStart(now: number, back: number) {
  return new Date(Math.floor((now + LK_OFFSET) / DAY) * DAY - LK_OFFSET - back * DAY);
}

export type DayStat = { date: string; orders: number; chats: number };

/**
 * WhatsApp button clicks for one stall over the last `days` Sri Lankan calendar
 * days (today included): item order clicks, shop "chat" clicks, per item (all
 * items, most clicked first), per day, and the same totals for the period
 * before, for comparison. One aggregation on the {stallId, createdAt} index.
 */
export async function getClickStats(stallId: Types.ObjectId | string, days: StatRange) {
  await connectDB();
  const sid = new Types.ObjectId(String(stallId));
  const now = Date.now();
  const since = lkDayStart(now, days - 1);
  const prevSince = lkDayStart(now, days * 2 - 1);
  const isOrder = { $cond: [{ $ifNull: ["$itemId", false] }, 1, 0] };
  const isChat = { $cond: [{ $ifNull: ["$itemId", false] }, 0, 1] };

  type Facets = {
    perItem: { _id: Types.ObjectId | null; n: number }[];
    daily: { _id: string; orders: number; chats: number }[];
    prev: { orders: number; chats: number }[];
  };
  const [[f], items] = await Promise.all([
    Click.aggregate<Facets>([
      { $match: { stallId: sid, createdAt: { $gte: prevSince } } },
      {
        $facet: {
          perItem: [{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $ifNull: ["$itemId", null] }, n: { $sum: 1 } } }],
          daily: [
            { $match: { createdAt: { $gte: since } } },
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+05:30" } }, orders: { $sum: isOrder }, chats: { $sum: isChat } } },
          ],
          prev: [{ $match: { createdAt: { $lt: since } } }, { $group: { _id: null, orders: { $sum: isOrder }, chats: { $sum: isChat } } }],
        },
      },
    ]),
    Item.find({ stallId: sid }, { name: 1, slug: 1, images: { $slice: 1 } }).sort({ sort: 1 }).lean(),
  ]);

  const byItem = new Map(f.perItem.filter((g) => g._id).map((g) => [String(g._id), g.n]));
  const perItem = items
    .map((i) => ({ id: String(i._id), name: i.name, slug: i.slug, cover: i.images?.[0] ?? null, clicks: byItem.get(String(i._id)) ?? 0 }))
    .sort((a, b) => b.clicks - a.clicks);
  // clicks on items deleted since still count as orders in the totals
  const orders = f.perItem.reduce((s, g) => s + (g._id ? g.n : 0), 0);
  const chats = f.perItem.find((g) => !g._id)?.n ?? 0;

  const byDay = new Map(f.daily.map((d) => [d._id, d]));
  const daily: DayStat[] = Array.from({ length: days }, (_, k) => {
    const date = new Date(since.getTime() + k * DAY + LK_OFFSET).toISOString().slice(0, 10);
    const d = byDay.get(date);
    return { date, orders: d?.orders ?? 0, chats: d?.chats ?? 0 };
  });

  return {
    days,
    orders,
    chats,
    perItem,
    max: Math.max(1, ...perItem.map((i) => i.clicks)),
    daily,
    prev: { orders: f.prev[0]?.orders ?? 0, chats: f.prev[0]?.chats ?? 0 },
  };
}
