import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/services/explore";
import { SITE_URL } from "@/lib/site";

// Rendered on request (no DB needed at build); the query itself is cached for an hour (tag "explore").
export const dynamic = "force-dynamic";

const STATIC = ["/", "/explore", "/about", "/contact", "/terms", "/privacy"];

/** Landing + info pages and every live shop/item, each with its Sinhala alternate. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entry = (path: string, lastModified?: Date | null, priority?: number): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    ...(lastModified ? { lastModified } : {}),
    ...(priority ? { priority } : {}),
    alternates: { languages: { en: `${SITE_URL}${path === "/" ? "" : path}`, si: `${SITE_URL}/si${path === "/" ? "" : path}` } },
  });
  let live: Awaited<ReturnType<typeof getSitemapEntries>> = { shops: [], items: [] };
  try {
    live = await getSitemapEntries();
  } catch (e) {
    console.error("[sitemap]", e); // DB down: still serve the static part
  }
  return [
    ...STATIC.map((p) => entry(p, null, p === "/" ? 1 : 0.6)),
    ...live.shops.map((s) => entry(`/${s.slug}`, s.updatedAt, 0.8)),
    ...live.items.map((i) => entry(`/${i.path}`, i.updatedAt, 0.5)),
  ];
}
