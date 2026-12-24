import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ItemForm } from "@/components/dash/ItemForm";
import { ArrowLeft } from "@/components/ui/Icons";
import { sellerPage } from "@/lib/dash";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { itemLimitFor } from "@/lib/services/item";
import { Item } from "@/models/Item";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/items/new">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.itemForm.newTitle };
}

export default async function NewItemPage({ params }: PageProps<"/[lang]/dashboard/items/new">) {
  const { lang, stall, t } = await sellerPage((await params).lang, "/dashboard/items/new");
  const [count, limit] = await Promise.all([Item.countDocuments({ stallId: stall._id }), itemLimitFor(stall)]);
  if (count >= limit) redirect(localePath(lang, "/dashboard/items")); // limit is enforced again on save

  return (
    <div className="space-y-4">
      <Link href={localePath(lang, "/dashboard/items")} className="-my-2 inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft /> {t.itemForm.backToItems}
      </Link>
      <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{t.itemForm.newTitle}</h1>
      <ItemForm t={t} lang={lang} initial={{ name: "", price: "", description: "", images: [], inStock: true, attrs: [] }} />
    </div>
  );
}
