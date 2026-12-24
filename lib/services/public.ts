import { unstable_cache } from "next/cache";
import { cache } from "react";
import { Types } from "mongoose";
import { cityName, findCityKey } from "../cities";
import { connectDB } from "../db";
import { RESERVED_SLUGS, SLUG_RE } from "../slug-core";
import { Item } from "@/models/Item";
import { Stall } from "@/models/Stall";

/**
 * Read-only queries for the public shop pages. Only public fields leave this
 * module (no ownerId, plan, suspension reason…).
 * Cached across requests with the tag `shop:<slug>` (lib/revalidate.ts expires
 * it on every seller/admin change); the cached pages and share images that read
 * this data inherit the tag. React cache() dedupes within one request.
 */

export const shopTag = (slug: string) => `shop:${slug}`;

export type PublicStall = {
  id: string;
  slug: string;
  name: string;
  bio: string;
  /** English town name (pages replace it with the localized name via cityKey). */
  city: string;
  cityKey: string;
  category: string;
  whatsapp: string;
  logo: string | null;
  cover: string | null;
  accent: string;
  live: boolean;
};

export type PublicItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  inStock: boolean;
  attrs: [string, string][];
};

/** The shop with its town name in the page's language (falls back to whatever the seller typed before towns became a list). */
export function localizeStall<S extends { city: string; cityKey: string }>(stall: S, lang: "en" | "si"): S {
  const name = cityName(stall.cityKey, lang);
  return name && name !== stall.city ? { ...stall, city: name } : stall;
}

/** Live = active and not past its paid period (the daily cron flips status, this covers the gap). */
export const isLive = (s: { status: string; expiresAt?: Date | null }) =>
  s.status === "active" && (!s.expiresAt || s.expiresAt.getTime() > Date.now());

const validSlug = (s: string) => SLUG_RE.test(s) && !RESERVED_SLUGS.has(s);

type StallLean = {
  _id: Types.ObjectId;
  slug: string;
  name: string;
  bio?: string | null;
  city?: string | null;
  cityKey?: string | null;
  category?: string | null;
  whatsapp?: string | null;
  logoPublicId?: string | null;
  coverPublicId?: string | null;
  theme?: { accent?: string | null } | null;
  status: string;
  expiresAt?: Date | null;
};

function toPublicStall(s: StallLean): PublicStall {
  return {
    id: String(s._id),
    slug: s.slug,
    name: s.name,
    bio: s.bio ?? "",
    city: s.city ?? "",
    cityKey: s.cityKey ?? findCityKey(s.city) ?? "",
    category: s.category ?? "other",
    whatsapp: s.whatsapp ?? "",
    logo: s.logoPublicId ?? null,
    cover: s.coverPublicId ?? null,
    accent: s.theme?.accent ?? "#F5B700",
    live: isLive(s),
  };
}

type ItemLean = {
  _id: Types.ObjectId;
  slug: string;
  name: string;
  description?: string | null;
  price: number;
  images?: string[] | null;
  inStock: boolean;
  attrs?: Map<string, string> | Record<string, string> | null;
};

function toPublicItem(i: ItemLean): PublicItem {
  const attrs = i.attrs instanceof Map ? [...i.attrs.entries()] : Object.entries(i.attrs ?? {});
  return {
    id: String(i._id),
    slug: i.slug,
    name: i.name,
    description: i.description ?? "",
    price: i.price,
    images: [...(i.images ?? [])],
    inStock: i.inStock,
    attrs: attrs.map(([k, v]) => [k, String(v)]),
  };
}

const STALL_FIELDS = { slug: 1, name: 1, bio: 1, city: 1, cityKey: 1, category: 1, whatsapp: 1, logoPublicId: 1, coverPublicId: 1, theme: 1, status: 1, expiresAt: 1 };

async function loadPublicStall(slug: string) {
  await connectDB();
  const s = await Stall.findOne({ slug }, STALL_FIELDS).lean<StallLean>();
  if (!s) return null;
  const stall = toPublicStall(s);
  const items = stall.live ? await listStallItems(s._id) : [];
  return { stall, items };
}

/** Shop by slug. `items` is empty unless the shop is live (closed shops show no items). */
export const getPublicStall = cache(async (slug: string) => {
  if (!validSlug(slug)) return null;
  return unstable_cache(() => loadPublicStall(slug), ["public-stall", slug], { tags: [shopTag(slug)], revalidate: 300 })();
});

async function listStallItems(stallId: Types.ObjectId) {
  const rows = await Item.find({ stallId }).sort({ sort: 1, createdAt: 1 }).lean<ItemLean[]>();
  return rows.map(toPublicItem);
}

/** Item page data: the item + a few others from the same shop. Null if shop isn't live. */
export const getPublicItem = cache(async (slug: string, itemSlug: string) => {
  const data = await getPublicStall(slug);
  if (!data) return null;
  if (!data.stall.live) return { stall: data.stall, item: null, more: [] };
  const item = data.items.find((i) => i.slug === itemSlug) ?? null;
  const more = item ? data.items.filter((i) => i.id !== item.id).slice(0, 4) : [];
  return { stall: data.stall, item, more };
});

/** Seller's own shop for /dashboard/preview: same shape, items shown whatever the status. */
export async function getPreviewStall(ownerId: string) {
  await connectDB();
  const s = await Stall.findOne({ ownerId }, STALL_FIELDS).lean<StallLean>();
  if (!s) return null;
  return { stall: toPublicStall(s), items: await listStallItems(s._id), status: s.status };
}
