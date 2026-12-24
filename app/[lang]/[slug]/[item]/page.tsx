import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemView } from "@/components/stall/ItemView";
import { ClosedShop, ShopFooter, ShopHeader } from "@/components/stall/ShopChrome";
import { cldUrl } from "@/lib/cld-url";
import { fill, getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getPublicItem, localizeStall } from "@/lib/services/public";
import { clip, shopMetadata } from "@/lib/shop-meta";
import { absoluteUrl } from "@/lib/site";
import { formatRs } from "@/lib/whatsapp";

export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[slug]/[item]">): Promise<Metadata> {
  const { lang: raw, slug, item: itemSlug } = await params;
  const lang = asLocale(raw);
  const t = getDict(lang);
  const data = await getPublicItem(slug, itemSlug);
  const path = `/${slug}/${itemSlug}`;
  if (!data) return { title: t.shop.notFoundTitle, robots: { index: false } };
  if (!data.stall.live)
    return shopMetadata({ lang, path, title: t.shop.closedTitle, description: t.shop.closedSub, ogLocale: t.meta.ogLocale, index: false });
  if (!data.item) return { title: t.shop.notFoundTitle, robots: { index: false } };
  const { item, stall } = data;
  const price = fill(t.shop.rs, { price: formatRs(item.price) });
  return shopMetadata({
    lang,
    path,
    title: `${item.name} · ${price} · ${stall.name}`,
    description: clip(item.description || `${item.name} · ${price}. ${t.shop.order}.`, 160),
    ogLocale: t.meta.ogLocale,
    index: true,
  });
}

export default async function ItemPage({ params }: PageProps<"/[lang]/[slug]/[item]">) {
  const { lang: raw, slug, item: itemSlug } = await params;
  const lang = asLocale(raw);
  const t = getDict(lang);
  const data = await getPublicItem(slug, itemSlug);
  if (!data || (data.stall.live && !data.item)) notFound();
  const { item, more } = data;
  const stall = localizeStall(data.stall, lang);
  const itemUrl = absoluteUrl(`/${slug}/${itemSlug}`);

  const jsonLd =
    item &&
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: item.name,
      description: item.description || undefined,
      image: item.images.slice(0, 3).map((id) => cldUrl(id, { w: 1080, h: 1080 })),
      url: itemUrl,
      brand: { "@type": "Brand", name: stall.name },
      offers: {
        "@type": "Offer",
        price: item.price,
        priceCurrency: "LKR",
        availability: item.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: itemUrl,
      },
    }).replace(/</g, "\\u003c");

  return (
    <>
      <ShopHeader t={t.shop} lang={lang} path={`/${slug}/${itemSlug}`} />
      <main>
        {stall.live && item ? (
          <>
            <ItemView
              stall={stall}
              item={item}
              more={more}
              t={t.shop}
              shopHref={localePath(lang, `/${slug}`)}
              itemHref={(s) => localePath(lang, `/${slug}/${s}`)}
              itemUrl={itemUrl}
              track
            />
            {/* Product rich result: name, photos, price in LKR, stock */}
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd || "" }} />
          </>
        ) : (
          <ClosedShop t={t.shop} lang={lang} title={t.shop.closedTitle} sub={t.shop.closedSub} />
        )}
      </main>
      <ShopFooter t={t.shop} lang={lang} stickyBar />
    </>
  );
}
