import { revalidateTag } from "next/cache";
import { shopTag } from "./services/public";

/**
 * Public shop pages are cached (ISR + data cache tagged `shop:<slug>`). Call
 * after anything that changes what buyers see: shop + item pages and their
 * share images, in every language, expire immediately (not stale-while-revalidate).
 */
export function revalidateStallPages(...slugs: (string | null | undefined)[]) {
  const list = [...new Set(slugs.filter((s): s is string => !!s))];
  for (const slug of list) revalidateTag(shopTag(slug), { expire: 0 });
  if (list.length) revalidateTag(EXPLORE_TAG, { expire: 0 }); // /explore + sitemap list live shops
}

export const EXPLORE_TAG = "explore";
