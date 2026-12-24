import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewBanner } from "@/components/stall/PreviewBanner";
import { ShopFooter, ShopHeader } from "@/components/stall/ShopChrome";
import { StallView } from "@/components/stall/StallView";
import { sellerPage } from "@/lib/dash";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getPreviewStall } from "@/lib/services/public";
import { absoluteUrl } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/preview">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).shop.preview };
}

/** The seller's own shop exactly as buyers will see it, whatever its status. Clicks aren't logged. */
export default async function PreviewPage({ params }: PageProps<"/[lang]/dashboard/preview">) {
  const { lang, actor } = await sellerPage((await params).lang, "/dashboard/preview");
  const t = getDict(lang);
  const data = await getPreviewStall(actor.id);
  if (!data) notFound();
  const { stall, items } = data;
  return (
    <>
      <PreviewBanner t={t.shop} lang={lang} live={stall.live} slug={stall.slug} statusLabel={stall.live ? t.dash.status.active : t.dash.status.draft} />
      <ShopHeader t={t.shop} lang={lang} path="/dashboard/preview" />
      <main>
        <StallView
          stall={stall}
          items={items}
          t={t.shop}
          categoryLabel={t.dash.categories[stall.category as keyof typeof t.dash.categories] ?? ""}
          itemHref={(s) => localePath(lang, `/dashboard/preview/${s}`)}
          shopUrl={absoluteUrl(`/${stall.slug}`)}
          track={false}
        />
      </main>
      <ShopFooter t={t.shop} lang={lang} />
    </>
  );
}
