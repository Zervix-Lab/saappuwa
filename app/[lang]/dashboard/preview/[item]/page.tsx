import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemView } from "@/components/stall/ItemView";
import { PreviewBanner } from "@/components/stall/PreviewBanner";
import { ShopFooter, ShopHeader } from "@/components/stall/ShopChrome";
import { sellerPage } from "@/lib/dash";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getPreviewStall } from "@/lib/services/public";
import { absoluteUrl } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/preview/[item]">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).shop.preview };
}

export default async function PreviewItemPage({ params }: PageProps<"/[lang]/dashboard/preview/[item]">) {
  const { lang: raw, item: itemSlug } = await params;
  const { lang, actor } = await sellerPage(raw, `/dashboard/preview/${itemSlug}`);
  const t = getDict(lang);
  const data = await getPreviewStall(actor.id);
  const item = data?.items.find((i) => i.slug === itemSlug);
  if (!data || !item) notFound();
  const { stall } = data;
  return (
    <>
      <PreviewBanner t={t.shop} lang={lang} live={stall.live} slug={stall.slug} statusLabel={stall.live ? t.dash.status.active : t.dash.status.draft} />
      <ShopHeader t={t.shop} lang={lang} path={`/dashboard/preview/${itemSlug}`} />
      <main>
        <ItemView
          stall={stall}
          item={item}
          more={data.items.filter((i) => i.id !== item.id).slice(0, 4)}
          t={t.shop}
          shopHref={localePath(lang, "/dashboard/preview")}
          itemHref={(s) => localePath(lang, `/dashboard/preview/${s}`)}
          itemUrl={absoluteUrl(`/${stall.slug}/${item.slug}`)}
          track={false}
        />
      </main>
      <ShopFooter t={t.shop} lang={lang} stickyBar />
    </>
  );
}
