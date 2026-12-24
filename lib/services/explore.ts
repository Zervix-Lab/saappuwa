import { unstable_cache } from "next/cache";
import { cityByKey, findCityKey } from "../cities";
import { CATEGORIES } from "../constants";
import { connectDB } from "../db";
import { EXPLORE_TAG } from "../revalidate";
import { Item } from "@/models/Item";
import { Stall } from "@/models/Stall";

export const EXPLORE_PER_PAGE = 24;

export type ExploreCard = {
  slug: string;
  name: string;
  /** Town key from lib/cities.ts ("" for old shops whose typed town is unknown). */
  cityKey: string;
  /** English town name as stored (fallback label when cityKey is ""). */
  city: string;
  category: string;
  logo: string | null;
  cover: string | null;
  accent: string;
  items: number;
};

export type ExploreCity = { key: string; count: number };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Live = active and still within the paid period. Suspended/draft/expired never appear. */
const liveQuery = () => ({ status: "active", $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: null }] });

/**
 * Town filter: an indexed equality on cityKey. Shops created before towns became
 * a list have no cityKey yet (until scripts/backfill-cities.ts runs), so those
 * are matched by their typed English/Sinhala name as a fallback.
 */
function cityMatch(key: string) {
  const c = cityByKey(key);
  if (!c) return null;
  const names = [c.en, c.si].map((n) => `^\\s*${escapeRe(n)}\\s*$`).join("|");
  return { $or: [{ cityKey: key }, { cityKey: { $exists: false }, city: new RegExp(names, "i") }] };
}

async function loadExplore(category: string, cityKey: string, q: string, page: number) {
  await connectDB();
  const and: Record<string, unknown>[] = [liveQuery()];
  if ((CATEGORIES as readonly string[]).includes(category)) and.push({ category });
  const cm = cityKey ? cityMatch(cityKey) : null;
  if (cm) and.push(cm);
  if (q) and.push({ name: new RegExp(escapeRe(q), "i") });
  const query = and.length === 1 ? and[0] : { $and: and };
  const [rows, total] = await Promise.all([
    Stall.find(query, { slug: 1, name: 1, city: 1, cityKey: 1, category: 1, logoPublicId: 1, coverPublicId: 1, theme: 1 })
      .sort({ createdAt: -1 })
      .skip((page - 1) * EXPLORE_PER_PAGE)
      .limit(EXPLORE_PER_PAGE)
      .lean(),
    Stall.countDocuments(query),
  ]);
  const counts = new Map(
    (await Item.aggregate<{ _id: unknown; n: number }>([{ $match: { stallId: { $in: rows.map((r) => r._id) } } }, { $group: { _id: "$stallId", n: { $sum: 1 } } }])).map((c) => [
      String(c._id),
      c.n,
    ]),
  );
  const cards: ExploreCard[] = rows.map((s) => ({
    slug: s.slug,
    name: s.name,
    cityKey: s.cityKey ?? findCityKey(s.city) ?? "",
    city: s.city ?? "",
    category: s.category ?? "other",
    logo: s.logoPublicId ?? null,
    cover: s.coverPublicId ?? null,
    accent: s.theme?.accent ?? "#F5B700",
    items: counts.get(String(s._id)) ?? 0,
  }));
  return { cards, total, pages: Math.max(1, Math.ceil(total / EXPLORE_PER_PAGE)) };
}

/** Normalise the ?city= param: accepts a key ("kandy") or a typed name ("Kandy", "මහනුවර"); "" when unknown. */
export const exploreCityKey = (raw: string) => findCityKey(raw.trim().slice(0, 40)) ?? "";

/** Cached per filter combination (tag `explore`, refreshed on any shop change, else every 5 min). `city` is a town key. */
export function getExplore(category: string, city: string, q: string, page: number) {
  const c = category.slice(0, 20);
  const ci = exploreCityKey(city);
  const qq = q.trim().slice(0, 60);
  return unstable_cache(() => loadExplore(c, ci, qq, page), ["explore", c, ci, qq.toLowerCase(), String(page)], { tags: [EXPLORE_TAG], revalidate: 300 })();
}

/** Towns that have at least one live shop (for the filter), most shops first. Labels are looked up per language by the page. */
export const getExploreCities = unstable_cache(
  async (): Promise<ExploreCity[]> => {
    await connectDB();
    const g = await Stall.aggregate<{ _id: { k: string | null; c: string | null }; n: number }>([
      { $match: liveQuery() },
      { $group: { _id: { k: "$cityKey", c: "$city" }, n: { $sum: 1 } } },
    ]);
    // Old shops (no cityKey) are folded into the matching town by name; unknown typed towns are dropped.
    const byKey = new Map<string, number>();
    for (const row of g) {
      const key = row._id.k || findCityKey(row._id.c);
      if (key) byKey.set(key, (byKey.get(key) ?? 0) + row.n);
    }
    return [...byKey]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
      .slice(0, 80);
  },
  ["explore-cities"],
  { tags: [EXPLORE_TAG], revalidate: 300 },
);

/** Every live shop + item, for the sitemap. */
export const getSitemapEntries = unstable_cache(
  async () => {
    await connectDB();
    const stalls = await Stall.find(liveQuery(), { slug: 1, updatedAt: 1 }).limit(5000).lean();
    const items = await Item.find({ stallId: { $in: stalls.map((s) => s._id) } }, { slug: 1, stallId: 1, updatedAt: 1 }).limit(20000).lean();
    const slugOf = new Map(stalls.map((s) => [String(s._id), s.slug]));
    return {
      shops: stalls.map((s) => ({ slug: s.slug, updatedAt: (s as { updatedAt?: Date }).updatedAt ?? null })),
      items: items.map((i) => ({ path: `${slugOf.get(String(i.stallId))}/${i.slug}`, updatedAt: (i as { updatedAt?: Date }).updatedAt ?? null })),
    };
  },
  ["sitemap"],
  { tags: [EXPLORE_TAG], revalidate: 3600 },
);
