"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { createItemAction, deleteItemAction, updateItemAction } from "@/app/[lang]/dashboard/actions";
import { cldUrl } from "@/lib/cld-url";
import { MAX_ITEM_IMAGES } from "@/lib/constants";
import type { Dict } from "@/lib/i18n";
import { localePath, type Locale } from "@/lib/i18n/config";
import { MultiImageUpload } from "./ImageUpload";
import { errText } from "./errors";
import { Alert, btnDanger, btnPrimary, cardCls, Field, inputCls, Spinner } from "./ui";

export type ItemFormValues = {
  name: string;
  price: string;
  description: string;
  images: string[];
  inStock: boolean;
  attrs: { k: string; v: string }[];
};

export function ItemForm({ t, lang, itemId, initial }: { t: Dict["dash"]; lang: Locale; itemId?: string; initial: ItemFormValues }) {
  const f = t.itemForm;
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [pending, start] = useTransition();
  const [deleting, startDelete] = useTransition();
  const set = <K extends keyof ItemFormValues>(k: K, val: ItemFormValues[K]) => {
    setError(null);
    setV((cur) => ({ ...cur, [k]: val }));
  };
  const itemsPath = localePath(lang, "/dashboard/items");

  function submit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const payload = { ...v, attrs: v.attrs.filter((a) => a.k.trim() && a.v.trim()) };
      const r = itemId ? await updateItemAction(itemId, payload) : await createItemAction(payload);
      if (r.ok) {
        router.push(itemsPath);
        router.refresh();
      } else setError({ text: errText(t.errors, r.error), field: r.field });
    });
  }

  function remove() {
    if (!itemId || !confirm(f.confirmDelete)) return;
    startDelete(async () => {
      const r = await deleteItemAction(itemId);
      if (r.ok || r.error === "not_found") {
        router.push(itemsPath);
        router.refresh();
      } else setError({ text: errText(t.errors, r.error) });
    });
  }

  const err = (field: string) => (error?.field === field ? error.text : null);
  const busy = pending || deleting;

  const priceNum = Number(v.price.replace(/[,\s]/g, ""));
  const section = (title: string, icon: string) => (
    <h2 className="mb-4 flex items-center gap-2.5 text-[15px] font-bold">
      <span className="grid size-8 place-items-center rounded-xl bg-turmeric/20" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon} />
        </svg>
      </span>
      {title}
    </h2>
  );

  return (
    <form onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]" noValidate>
      <div className="min-w-0 space-y-5">
        <section className={cardCls}>
          {section(f.photosLabel, "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z")}
          <MultiImageUpload value={v.images} initial={initial.images} onChange={(ids) => set("images", ids)} t={t.upload} max={MAX_ITEM_IMAGES} />
          <p className="mt-2 text-sm text-muted">{f.photosHint}</p>
        </section>

        <section className={`${cardCls} space-y-5`}>
          {section(f.basics, "M4 20h4L19 9l-4-4L4 16zM13 7l4 4")}
          <Field id="it-name" label={f.nameLabel} error={err("name")}>
            <input id="it-name" className={`${inputCls} py-3.5`} value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={80} placeholder={f.namePh} aria-invalid={!!err("name")} required />
          </Field>

          <Field id="it-price" label={f.priceLabel} error={err("price")}>
            <div className="flex items-stretch overflow-hidden rounded-2xl bg-white ring-1 ring-ink/12 focus-within:ring-2 focus-within:ring-turmeric">
              <span className="flex select-none items-center bg-bg px-4 text-[15px] font-bold text-ink/60">Rs.</span>
              <input
                id="it-price"
                className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-[18px] font-bold text-ink outline-none placeholder:font-normal placeholder:text-ink/35"
                value={v.price}
                onChange={(e) => set("price", e.target.value.replace(/[^\d,]/g, "").slice(0, 11))}
                inputMode="numeric"
                placeholder={f.pricePh}
                aria-invalid={!!err("price")}
                required
              />
            </div>
          </Field>

          <Field id="it-desc" label={f.descriptionLabel} error={err("description")}>
            <textarea id="it-desc" className={`${inputCls} min-h-28 resize-y`} value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={2000} placeholder={f.descriptionPh} />
          </Field>
        </section>

        <section className={cardCls}>
          {section(f.availability, "m5 12 4.5 4.5L19 7")}
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-bg px-4 py-3.5">
            <span>
              <span className="block text-[15px] font-semibold">{f.inStockLabel}</span>
              <span className="block text-xs text-muted">{f.availabilityHint}</span>
            </span>
            <input type="checkbox" role="switch" checked={v.inStock} onChange={(e) => set("inStock", e.target.checked)} className="peer sr-only" />
            <span className="relative h-7 w-12 shrink-0 rounded-full bg-ink/20 transition-colors after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-wa peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-turmeric/60" />
          </label>
        </section>

        <section className={`${cardCls} space-y-3`}>
          {section(f.detailsLabel, "M4 6h16M4 12h16M4 18h10")}
          {v.attrs.map((a, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2">
              <input
                aria-label={f.detailKeyPh}
                className={inputCls}
                value={a.k}
                maxLength={20}
                placeholder={f.detailKeyPh}
                onChange={(e) => set("attrs", v.attrs.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))}
              />
              <input
                aria-label={f.detailValuePh}
                className={inputCls}
                value={a.v}
                maxLength={60}
                placeholder={f.detailValuePh}
                onChange={(e) => set("attrs", v.attrs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))}
              />
              <button
                type="button"
                aria-label={f.removeDetail}
                onClick={() => set("attrs", v.attrs.filter((_, j) => j !== i))}
                className="grid size-12 shrink-0 place-items-center rounded-2xl text-ink/50 ring-1 ring-ink/10 hover:text-chili"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          ))}
          {v.attrs.length < 6 && (
            <button type="button" onClick={() => set("attrs", [...v.attrs, { k: "", v: "" }])} className="rounded-full border-2 border-dashed border-ink/15 px-4 py-2 text-sm font-semibold text-ink/70 hover:border-ink/30 hover:text-ink">
              + {f.addDetail}
            </button>
          )}
        </section>

        {error && !["name", "price", "description"].includes(error.field ?? "") && <Alert>{error.text}</Alert>}

        <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap items-center justify-between gap-3 rounded-full lg:bottom-4">
          <button type="submit" className={`${btnPrimary} h-13 flex-1 text-[16px] shadow-[0_14px_30px_-12px_rgb(11_13_18/0.7)] sm:flex-none sm:px-10`} disabled={busy}>
            {pending ? (
              <>
                <Spinner /> {f.saving}
              </>
            ) : (
              f.save
            )}
          </button>
          {itemId && (
            <button type="button" onClick={remove} className={`${btnDanger} bg-white`} disabled={busy}>
              {deleting ? f.deleting : f.delete}
            </button>
          )}
        </div>
      </div>

      {/* wide screens: how the item will look to customers, updated as you type */}
      <aside className="sticky top-24 hidden lg:block" aria-label={f.preview}>
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
          <span className="size-2 rounded-full bg-wa" aria-hidden /> {f.preview}
        </p>
        <div className="rounded-3xl bg-white p-2.5 shadow-[0_30px_60px_-30px_rgb(15_23_42/0.5)] ring-1 ring-ink/5">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-bg">
            {v.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
              <img src={cldUrl(v.images[0], { w: 520, h: 520 })} alt="" loading="lazy" className={`size-full object-cover ${v.inStock ? "" : "opacity-60 grayscale"}`} />
            ) : (
              <span className="grid size-full place-items-center text-ink/20" aria-hidden>
                <svg viewBox="0 0 24 24" className="size-14" fill="none" stroke="currentColor" strokeWidth="1.4">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
                </svg>
              </span>
            )}
            {!v.inStock && <span className="absolute left-2 top-2 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-white">{t.items.soldOut}</span>}
          </div>
          <div className="px-2 pb-2 pt-3">
            <p className="line-clamp-2 font-bold leading-snug">{v.name.trim() || f.previewName}</p>
            <p className="mt-0.5 text-lg font-extrabold">Rs. {Number.isFinite(priceNum) && priceNum > 0 ? priceNum.toLocaleString("en-LK") : "—"}</p>
            {v.attrs.filter((a) => a.k && a.v).slice(0, 3).map((a, i) => (
              <p key={i} className="truncate text-xs text-muted">
                {a.k}: <span className="font-semibold text-ink">{a.v}</span>
              </p>
            ))}
          </div>
          <div className="mx-1 mb-1 flex h-10 items-center justify-center rounded-full bg-wa text-sm font-bold">{t.onboarding.orderButton}</div>
        </div>
      </aside>
    </form>
  );
}
