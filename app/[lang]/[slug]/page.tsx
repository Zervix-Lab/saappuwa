import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClosedShop, ShopFooter, ShopHeader } from "@/components/stall/ShopChrome";
import { StallView } from "@/components/stall/StallView";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getPublicStall, localizeStall } from "@/lib/services/public";
import { clip, shopMetadata } from "@/lib/shop-meta";
import { absoluteUrl } from "@/lib/site";

// Cached HTML (ISR): built on the first visit, refreshed when the seller edits
// (revalidateStallPages) or at most every 5 minutes. No shops are prebuilt.
export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[slug]">): Promise<Metadata> {
  const { lang: raw, slug } = await params;
  const lang = asLocale(raw);
  const t = getDict(lang);
  const data = await getPublicStall(slug);
  if (!data) return { title: t.shop.notFoundTitle, robots: { index: false } };
  const stall = localizeStall(data.stall, lang);
  if (!stall.live)
    return shopMetadata({ lang, path: `/${slug}`, title: t.shop.closedTitle, description: t.shop.closedSub, ogLocale: t.meta.ogLocale, index: false });
  const where = [t.dash.categories[stall.category as keyof typeof t.dash.categories], stall.city].filter(Boolean).join(" · ");
  return shopMetadata({
    lang,
    path: `/${slug}`,
    title: stall.name,
    description: clip(stall.bio || `${stall.name} · ${where}. ${t.shop.order}.`, 160),
    ogLocale: t.meta.ogLocale,
    index: true,
  });
}

export default async function StallPage({ params }: PageProps<"/[lang]/[slug]">) {
  const { lang: raw, slug } = await params;
  const lang = asLocale(raw);
  const t = getDict(lang);
  const data = await getPublicStall(slug);
  if (!data) notFound();
  const { items } = data;
  const stall = localizeStall(data.stall, lang);

  return (
    <>
      <ShopHeader t={t.shop} lang={lang} path={`/${slug}`} />
      <main>
        {stall.live ? (
          <StallView
            stall={stall}
            items={items}
            t={t.shop}
            categoryLabel={t.dash.categories[stall.category as keyof typeof t.dash.categories] ?? ""}
            itemHref={(s) => localePath(lang, `/${slug}/${s}`)}
            shopUrl={absoluteUrl(`/${slug}`)}
            track
          />
        ) : (
          <ClosedShop t={t.shop} lang={lang} title={t.shop.closedTitle} sub={t.shop.closedSub} />
        )}
      </main>
      <ShopFooter t={t.shop} lang={lang} />
    </>
  );
}
