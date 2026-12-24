import Link from "next/link";
import type { CSSProperties } from "react";
import { preconnect, preload } from "react-dom";
import { BoxIcon, PinIcon, TagIcon } from "@/components/ui/Icons";
import { cldSrcSet, cldSrcSetW, cldUrl } from "@/lib/cld-url";
import { readableOn } from "@/lib/color";
import { fill, type Dict } from "@/lib/i18n";
import type { PublicItem, PublicStall } from "@/lib/services/public";
import { formatRs, waLink } from "@/lib/whatsapp";
import { WaLabel, waBtnCls } from "./ShopChrome";
import { WhatsAppButton } from "./WhatsAppButton";

type T = Dict["shop"];
const COVER_SIZES = "(min-width: 1024px) 992px, 100vw";

/** Stagger index for entrance animations: the first 8 cards rise one after another, the rest reveal on scroll. */
const stagger = (i?: number) => (i === undefined ? "" : i < 8 ? "rise" : "reveal");
const staggerStyle = (i?: number) => (i !== undefined && i < 8 ? ({ "--i": i } as CSSProperties) : undefined);

export function ItemCard({ item, href, t, eager, index }: { item: PublicItem; href: string; t: T; eager?: boolean; index?: number }) {
  const img = item.images[0];
  return (
    <Link
      href={href}
      prefetch={false}
      style={staggerStyle(index)}
      className={`group lift press zoom-img block rounded-3xl bg-white p-2 ring-1 ring-ink/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60 ${stagger(index)}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-[1.15rem] bg-bg">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
          <img
            src={cldUrl(img, { w: 360, h: 360 })}
            srcSet={cldSrcSetW(img, [240, 360, 480, 720])}
            sizes="(min-width: 1024px) 230px, (min-width: 640px) 30vw, 46vw"
            alt={item.name}
            width={360}
            height={360}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            decoding="async"
            className={`size-full object-cover ${item.inStock ? "" : "opacity-60 grayscale"}`}
          />
        ) : (
          <div className="grid size-full place-items-center text-ink/20" aria-hidden>
            <BoxIcon className="size-10" />
          </div>
        )}
        {!item.inStock && <span className="absolute left-2 top-2 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-white">{t.soldOut}</span>}
      </div>
      <div className="px-1.5 pb-1.5 pt-2.5">
        <p className="line-clamp-2 text-[15px] font-semibold leading-snug">{item.name}</p>
        <p className="mt-1 text-[15px] font-extrabold tracking-[-0.01em]">{fill(t.rs, { price: formatRs(item.price) })}</p>
      </div>
    </Link>
  );
}

/**
 * The public shop page body (also used by /dashboard/preview).
 * `itemHref` builds item links; `shopUrl` is what the WhatsApp message links to.
 */
export function StallView({
  stall,
  items,
  t,
  categoryLabel,
  itemHref,
  shopUrl,
  track,
}: {
  stall: PublicStall;
  items: PublicItem[];
  t: T;
  categoryLabel: string;
  itemHref: (slug: string) => string;
  shopUrl: string;
  track: boolean;
}) {
  const vars = { "--accent": stall.accent, "--on-accent": readableOn(stall.accent) } as CSSProperties;
  // LCP: start the cover download with the HTML head, not when the <img> is parsed.
  preconnect("https://res.cloudinary.com");
  if (stall.cover)
    preload(cldUrl(stall.cover, { w: 1080, h: 360, eco: true }), {
      as: "image",
      fetchPriority: "high",
      imageSrcSet: cldSrcSetW(stall.cover, [480, 720, 1080, 1440], 1 / 3, true),
      imageSizes: COVER_SIZES,
    });
  const count = items.length === 1 ? t.itemCountOne : fill(t.itemCount, { count: items.length });

  return (
    <div style={vars}>
      <div className="mx-auto max-w-5xl md:px-4 md:pt-4">
        <div className="relative aspect-[12/5] overflow-hidden bg-[var(--accent)] md:aspect-[3/1] md:rounded-[2rem]">
          {stall.cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing; LCP image
            <img
              src={cldUrl(stall.cover, { w: 1080, h: 360, eco: true })}
              srcSet={cldSrcSetW(stall.cover, [480, 720, 1080, 1440], 1 / 3, true)}
              sizes={COVER_SIZES}
              alt=""
              width={1080}
              height={360}
              fetchPriority="high"
              className="size-full object-cover"
            />
          ) : (
            <div className="size-full bg-[radial-gradient(ellipse_at_30%_20%,rgb(255_255_255/0.45),transparent_60%)]" />
          )}
          {/* depth so the logo card reads against any photo */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/45 via-ink/10 to-transparent" aria-hidden />
        </div>
      </div>

      {/* Phones: logo overlaps the cover, text below. Wider screens: one white profile card lifted onto the cover. */}
      <section className="mx-auto max-w-5xl px-4">
        <div className="relative z-10 -mt-11 md:-mt-16 md:flex md:items-end md:gap-6 md:rounded-[2rem] md:bg-white md:p-6 md:shadow-[0_30px_60px_-34px_rgb(15_23_42/0.45)] md:ring-1 md:ring-ink/5 lg:gap-8 lg:p-7">
          <div className="pop size-24 shrink-0 overflow-hidden rounded-[1.6rem] bg-white ring-4 ring-white shadow-[0_14px_34px_-16px_rgb(15_23_42/0.5)] md:-mt-20 md:size-32 md:rounded-[2rem] lg:-mt-24 lg:size-36">
            {stall.logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
              <img src={cldUrl(stall.logo, { w: 144, h: 144 })} srcSet={cldSrcSet(stall.logo, { w: 144, h: 144 })} alt="" width={144} height={144} className="size-full object-cover" />
            ) : (
              <div className="grid size-full place-items-center bg-[var(--accent)] text-4xl font-extrabold text-[var(--on-accent)] md:text-5xl">{stall.name.slice(0, 1).toUpperCase()}</div>
            )}
          </div>

          <div className="min-w-0 md:flex-1">
            <h1 className="rise mt-3 text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em] md:mt-0 md:text-4xl lg:text-[2.6rem]" style={{ "--i": 1 } as CSSProperties}>
              {stall.name}
            </h1>
            <div className="rise mt-2.5 flex flex-wrap gap-2" style={{ "--i": 2 } as CSSProperties}>
              {categoryLabel && (
                <span className="chip md:bg-bg!">
                  <TagIcon className="size-3.5 text-ink/50" />
                  {categoryLabel}
                </span>
              )}
              {stall.city && (
                <span className="chip md:bg-bg!">
                  <PinIcon className="size-3.5 text-ink/50" />
                  {stall.city}
                </span>
              )}
              {items.length > 0 && (
                <span className="chip md:bg-bg!">
                  <BoxIcon className="size-3.5 text-ink/50" />
                  {count}
                </span>
              )}
            </div>
            {stall.bio && (
              <p className="rise mt-3.5 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-ink/80 md:mt-3" style={{ "--i": 3 } as CSSProperties}>
                {stall.bio}
              </p>
            )}
          </div>

          {stall.whatsapp && (
            <div className="rise mt-5 md:mt-0 md:shrink-0 md:self-end" style={{ "--i": 4 } as CSSProperties}>
              <WhatsAppButton href={waLink(stall.whatsapp, fill(t.waShop, { url: shopUrl }))} stallId={stall.id} track={track} className={`${waBtnCls} wa-pulse flex w-full sm:inline-flex sm:w-auto`}>
                <WaLabel>{t.chat}</WaLabel>
              </WhatsAppButton>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto mt-9 max-w-5xl px-4" aria-labelledby="items-h">
        <div className="flex items-baseline justify-between">
          <h2 id="items-h" className="text-lg font-extrabold tracking-[-0.02em]">
            {t.items}
          </h2>
          {items.length > 0 && <span className="text-sm font-medium text-muted">{count}</span>}
        </div>
        {items.length === 0 ? (
          <div className="rise mt-3 rounded-3xl bg-white px-5 py-12 text-center ring-1 ring-ink/5">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-bg text-ink/40" aria-hidden>
              <BoxIcon className="size-7" />
            </span>
            <p className="mt-4 text-[15px] font-medium text-muted">{t.noItems}</p>
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((it, i) => (
              <li key={it.id} className="min-w-0">
                <ItemCard item={it} href={itemHref(it.slug)} t={t} eager={i < 4} index={i} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
