import type { Metadata } from "next";
import Link from "next/link";
import { ItemsList } from "@/components/dash/ItemsList";
import { btnPrimary, cardCls } from "@/components/dash/ui";
import { sellerPage } from "@/lib/dash";
import { fill, getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { itemLimitFor } from "@/lib/services/item";
import { Item } from "@/models/Item";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/items">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.items.title };
}

const STEP_ICONS = [
  "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", // camera
  "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", // pencil
  "M5 19l1.4-4.2A8 8 0 1 1 9.2 17.6zM9 10c.5 2 2.5 4 4.5 4.5l1.2-1.2 2 1-.6 1.9c-3.5.3-7.6-3.8-7.3-7.3l1.9-.6 1 2z", // chat
];

export default async function ItemsPage({ params }: PageProps<"/[lang]/dashboard/items">) {
  const { lang, stall, t } = await sellerPage((await params).lang, "/dashboard/items");
  const [items, limit] = await Promise.all([
    Item.find({ stallId: stall._id }, { name: 1, price: 1, inStock: 1, images: { $slice: 1 } }).sort({ sort: 1, createdAt: 1 }).lean(),
    itemLimitFor(stall),
  ]);
  const full = items.length >= limit;
  const pct = Math.min(100, (items.length / Math.max(1, limit)) * 100);
  const addHref = localePath(lang, "/dashboard/items/new");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{t.items.title}</h1>
          <p className="mt-1 text-[15px] text-muted">{t.subs.items}</p>
        </div>
        {full ? (
          <span className={`${btnPrimary} pointer-events-none opacity-50`} aria-disabled>
            + {t.items.add}
          </span>
        ) : (
          <Link href={addHref} className={`${btnPrimary} shadow-[0_14px_30px_-14px_rgb(11_13_18/0.7)]`}>
            + {t.items.add}
          </Link>
        )}
      </div>

      {/* capacity */}
      <section className={`${cardCls} !py-4`}>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-muted">{t.items.capacity}</p>
          <p data-testid="item-limit" className={`text-sm font-bold ${full ? "text-chili" : "text-ink"}`}>
            {fill(t.items.limit, { count: items.length, limit })}
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-bg" aria-hidden>
          <div className={`h-full rounded-full ${full ? "bg-chili" : pct > 80 ? "bg-turmeric" : "bg-ink"}`} style={{ width: `${pct}%` }} />
        </div>
        {full && <p className="mt-2 text-sm font-medium text-chili">{t.items.limitReached}</p>}
      </section>

      {items.length === 0 ? (
        <section className={`${cardCls} px-6 py-10 text-center`}>
          <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-turmeric/20" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9h16l-1.5-4.5h-13zM5 9v10h14V9M9 19v-5h6v5" />
            </svg>
          </span>
          <h2 className="mt-4 text-xl font-extrabold">{t.items.empty}</h2>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{t.items.emptySub}</p>
          <ol className="mx-auto mt-6 grid max-w-lg gap-3 text-left sm:grid-cols-3">
            {t.items.steps.map((step, i) => (
              <li key={step} className="flex items-center gap-3 rounded-2xl bg-bg p-3 sm:flex-col sm:items-start">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-ink shadow-sm">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={STEP_ICONS[i]} />
                  </svg>
                </span>
                <span className="text-sm font-semibold">
                  <span className="text-muted">{i + 1}. </span>
                  {step}
                </span>
              </li>
            ))}
          </ol>
          <Link href={addHref} className={`${btnPrimary} mt-6`}>
            + {t.items.add}
          </Link>
        </section>
      ) : (
        <ItemsList
          t={t}
          initial={items.map((i) => ({
            id: String(i._id),
            name: i.name,
            price: i.price,
            inStock: i.inStock,
            cover: i.images?.[0] ?? null,
            href: localePath(lang, `/dashboard/items/${String(i._id)}`),
          }))}
        />
      )}
    </div>
  );
}
