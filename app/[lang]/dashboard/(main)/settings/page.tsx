import type { Metadata } from "next";
import { StallSettingsForm } from "@/components/dash/StallSettingsForm";
import { btnSecondary } from "@/components/dash/ui";
import { findCityKey } from "@/lib/cities";
import { sellerPage } from "@/lib/dash";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { formatLkMobile } from "@/lib/phone";
import { Item } from "@/models/Item";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/settings">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.settings.title };
}

export default async function SettingsPage({ params }: PageProps<"/[lang]/dashboard/settings">) {
  const { lang, stall, t } = await sellerPage((await params).lang, "/dashboard/settings");
  // first 4 items (cover only) for the live shop preview on wide screens
  const items = await Item.find({ stallId: stall._id }, { name: 1, price: 1, images: { $slice: 1 } }).sort({ sort: 1, createdAt: 1 }).limit(4).lean();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{t.settings.title}</h1>
          <p className="mt-1 text-[15px] text-muted">{t.subs.settings}</p>
        </div>
        {stall.status === "active" && (
          <a href={localePath(lang, `/${stall.slug}`)} target="_blank" rel="noopener" className={`${btnSecondary} h-10 px-4 text-sm`}>
            {t.settings.viewShop} <span aria-hidden>↗</span>
          </a>
        )}
      </div>
      <StallSettingsForm
        t={t}
        lang={lang}
        items={items.map((i) => ({ id: String(i._id), name: i.name, price: i.price, cover: i.images?.[0] ?? null }))}
        initial={{
          name: stall.name,
          slug: stall.slug,
          bio: stall.bio ?? "",
          whatsapp: stall.whatsapp ? formatLkMobile(stall.whatsapp) : "",
          category: stall.category ?? "other",
          city: stall.cityKey ?? findCityKey(stall.city) ?? "",
          accent: stall.theme?.accent ?? "#F5B700",
          logoPublicId: stall.logoPublicId ?? null,
          coverPublicId: stall.coverPublicId ?? null,
        }}
      />
    </div>
  );
}
