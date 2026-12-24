import Link from "next/link";
import type { CSSProperties } from "react";
import { preconnect, preload } from "react-dom";
import { ArrowLeft, ArrowRight, BoxIcon } from "@/components/ui/Icons";
import { cldSrcSet, cldSrcSetW, cldUrl } from "@/lib/cld-url";
import { fill, type Dict } from "@/lib/i18n";
import type { PublicItem, PublicStall } from "@/lib/services/public";
import { formatRs, itemMessage, waLink } from "@/lib/whatsapp";
import { Gallery } from "./Gallery";
import { GALLERY_SIZES, GALLERY_WIDTHS } from "./gallery-sizes";
import { WaLabel, waBtnCls } from "./ShopChrome";
import { ItemCard } from "./StallView";
import { WhatsAppButton } from "./WhatsAppButton";

type T = Dict["shop"];
const i = (n: number) => ({ "--i": n }) as CSSProperties;

/** Public item page body (also used by the dashboard preview). */
export function ItemView({
  stall,
  item,
  more,
  t,
  shopHref,
  itemHref,
  itemUrl,
  track,
}: {
  stall: PublicStall;
  item: PublicItem;
  more: PublicItem[];
  t: T;
  shopHref: string;
  itemHref: (slug: string) => string;
  itemUrl: string;
  track: boolean;
}) {
  const price = fill(t.rs, { price: formatRs(item.price) });
  const wa = stall.whatsapp ? waLink(stall.whatsapp, itemMessage(t.waItem, item.name, item.price, itemUrl)) : null;
  const label = item.inStock ? t.order : t.orderSoldOut;
  // LCP: first photo starts downloading with the HTML head.
  preconnect("https://res.cloudinary.com");
  if (item.images[0])
    preload(cldUrl(item.images[0], { w: 720, h: 720, eco: true }), {
      as: "image",
      fetchPriority: "high",
      imageSrcSet: cldSrcSetW(item.images[0], GALLERY_WIDTHS, 1, true),
      imageSizes: GALLERY_SIZES,
    });

  return (
    <div className="mx-auto max-w-5xl px-4 pt-4">
      <Link href={shopHref} prefetch={false} className="press rise inline-flex h-10 items-center gap-1.5 rounded-full bg-white pl-3 pr-4 text-sm font-semibold text-ink/80 ring-1 ring-ink/8 hover:text-ink">
        <ArrowLeft /> {fill(t.backTo, { name: stall.name })}
      </Link>

      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,480px)_1fr] md:gap-10">
        <div className="pop" style={i(1)}>
          {item.images.length > 0 ? (
            <Gallery images={item.images} alt={item.name} photoLabel={t.photo} />
          ) : (
            <div className="grid aspect-square place-items-center rounded-3xl bg-white text-ink/20 ring-1 ring-ink/5" aria-hidden>
              <BoxIcon className="size-16" />
            </div>
          )}
        </div>

        <div className="md:pt-2">
          <h1 className="rise text-[1.65rem] font-extrabold leading-tight tracking-[-0.03em] md:text-4xl" style={i(2)}>
            {item.name}
          </h1>
          <div className="rise mt-3 flex flex-wrap items-center gap-3" style={i(3)}>
            <p className="text-[1.75rem] font-extrabold tracking-[-0.02em]">{price}</p>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${item.inStock ? "bg-wa/15 text-wa-dark" : "bg-chili/10 text-chili"}`}>
              <span className={`size-1.5 rounded-full ${item.inStock ? "bg-wa" : "bg-chili"}`} aria-hidden />
              {item.inStock ? t.inStock : t.soldOut}
            </span>
          </div>

          {wa && (
            <div className="rise mt-6 hidden md:block" style={i(4)}>
              <WhatsAppButton href={wa} stallId={stall.id} itemId={item.id} track={track} className={`${waBtnCls} wa-pulse inline-flex`}>
                <WaLabel>{label}</WaLabel>
              </WhatsAppButton>
            </div>
          )}

          {item.description && (
            <p className="rise mt-6 whitespace-pre-line text-[15px] leading-relaxed text-ink/85" style={i(5)}>
              {item.description}
            </p>
          )}

          {item.attrs.length > 0 && (
            <dl className="rise mt-6 overflow-hidden rounded-3xl bg-white text-[15px] ring-1 ring-ink/5" style={i(6)}>
              {item.attrs.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          <Link href={shopHref} prefetch={false} className="lift press rise mt-6 flex items-center gap-3 rounded-3xl bg-white p-3 ring-1 ring-ink/5" style={i(7)}>
            <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-bg text-lg font-extrabold text-ink/60">
              {stall.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
                <img src={cldUrl(stall.logo, { w: 48, h: 48 })} srcSet={cldSrcSet(stall.logo, { w: 48, h: 48 })} alt="" width={48} height={48} loading="lazy" className="size-full object-cover" />
              ) : (
                stall.name.slice(0, 1).toUpperCase()
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{stall.name}</span>
              <span className="block text-sm text-muted">{stall.city}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink/70">
              {t.viewShop} <ArrowRight className="size-4" />
            </span>
          </Link>
        </div>
      </div>

      {more.length > 0 && (
        <section className="mt-12" aria-labelledby="more-h">
          <h2 id="more-h" className="text-lg font-extrabold tracking-[-0.02em]">
            {fill(t.moreFrom, { name: stall.name })}
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {more.map((it, n) => (
              <li key={it.id} className="min-w-0">
                <ItemCard item={it} href={itemHref(it.slug)} t={t} index={n + 8} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Phones: order button always in thumb reach */}
      {wa && (
        <div className="glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-line/80 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:hidden">
          <div className="mx-auto flex max-w-5xl items-center gap-3">
            <p className="shrink-0 text-lg font-extrabold tracking-[-0.02em]">{price}</p>
            <WhatsAppButton href={wa} stallId={stall.id} itemId={item.id} track={track} className={`${waBtnCls} wa-pulse flex flex-1 px-4`}>
              <WaLabel>{label}</WaLabel>
            </WhatsAppButton>
          </div>
        </div>
      )}
    </div>
  );
}
