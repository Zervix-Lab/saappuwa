import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemForm } from "@/components/dash/ItemForm";
import { ArrowLeft } from "@/components/ui/Icons";
import { sellerPage } from "@/lib/dash";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getOwnItem } from "@/lib/services/item";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/items/[itemId]">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.itemForm.editTitle };
}

export default async function EditItemPage({ params }: PageProps<"/[lang]/dashboard/items/[itemId]">) {
  const { lang: raw, itemId } = await params;
  const { lang, actor, t } = await sellerPage(raw, `/dashboard/items/${itemId}`);
  const item = await getOwnItem(actor, itemId); // scoped to the caller's stall
  if (!item) notFound();
  const attrs = item.attrs instanceof Map ? [...item.attrs.entries()] : Object.entries(item.attrs ?? {});

  return (
    <div className="space-y-4">
      <Link href={localePath(lang, "/dashboard/items")} className="-my-2 inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft /> {t.itemForm.backToItems}
      </Link>
      <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{t.itemForm.editTitle}</h1>
      <ItemForm
        t={t}
        lang={lang}
        itemId={String(item._id)}
        initial={{
          name: item.name,
          price: String(item.price),
          description: item.description ?? "",
          images: [...item.images],
          inStock: item.inStock,
          attrs: attrs.map(([k, v]) => ({ k, v: String(v) })),
        }}
      />
    </div>
  );
}
