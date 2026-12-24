import Link from "next/link";
import type { CSSProperties } from "react";
import { ShopFooter, ShopHeader } from "@/components/stall/ShopChrome";
import { SearchIcon } from "@/components/ui/Icons";
import { cldSrcSet, cldSrcSetW, cldUrl } from "@/lib/cld-url";
import { readableOn } from "@/lib/color";
import { CATEGORIES } from "@/lib/constants";
import { fill, getDict, localePath, type Locale } from "@/lib/i18n";
import { asLocale, pageMetadata } from "@/lib/i18n/meta";
import { cityName } from "@/lib/cities";
import { exploreCityKey, getExplore, getExploreCities, type ExploreCard } from "@/lib/services/explore";

export async function generateMetadata({ params }: PageProps<"/[lang]/explore">) {
  return pageMetadata((await params).lang, "explore");
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

function Card({ s, lang, catLabel, itemsLabel, index }: { s: ExploreCard; lang: Locale; catLabel: string; itemsLabel: string; index: number }) {
  const vars = { "--accent": s.accent, "--on-accent": readableOn(s.accent), ...(index < 8 ? { "--i": index } : {}) } as CSSProperties;
  return (
    <Link
      href={localePath(lang, `/${s.slug}`)}
      prefetch={false}
      style={vars}
      className={`group lift press zoom-img block overflow-hidden rounded-3xl bg-white ring-1 ring-ink/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60 ${index < 8 ? "rise" : "reveal"}`}
    >
      {/* Cover band from tablet width up; phones get a compact row (shorter list, fewer bytes). */}
      <div
        className="hidden aspect-[3/1] overflow-hidden sm:block"
        style={{ background: s.cover ? "var(--accent)" : `color-mix(in srgb, ${s.accent} 28%, white)` }}
      >
        {s.cover && (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
          <img
            src={cldUrl(s.cover, { w: 480, h: 160, eco: true })}
            srcSet={cldSrcSetW(s.cover, [360, 480, 720], 1 / 3, true)}
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 46vw, 92vw"
            alt=""
            width={480}
            height={160}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="relative flex items-center gap-3 p-3 sm:items-end sm:px-4 sm:pb-4 sm:pt-0">
        <div className="size-14 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-ink/5 sm:-mt-7 sm:ring-4 sm:ring-white">
          {s.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
            <img src={cldUrl(s.logo, { w: 56, h: 56 })} srcSet={cldSrcSet(s.logo, { w: 56, h: 56 })} alt="" width={56} height={56} loading="lazy" className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center bg-[var(--accent)] text-xl font-extrabold text-[var(--on-accent)]">{s.name.slice(0, 1).toUpperCase()}</div>
          )}
        </div>
        <div className="min-w-0 sm:pt-2">
          <p className="truncate text-[15px] font-bold">{s.name}</p>
          <p className="truncate text-sm text-muted">
            {[catLabel, cityName(s.cityKey, lang) || s.city].filter(Boolean).join(" · ")}
            {s.items > 0 ? ` · ${itemsLabel}` : ""}
          </p>
        </div>
      </div>
    </Link>
  );
}

/** Live shops only; filters are plain links + a GET form (no client JS). */
export default async function ExplorePage({ params, searchParams }: PageProps<"/[lang]/explore">) {
  const lang = asLocale((await params).lang);
  const d = getDict(lang);
  const t = d.shop;
  const p = d.pages.explore;
  const sp = await searchParams;
  const category = (CATEGORIES as readonly string[]).includes(str(sp.category)) ? str(sp.category) : "";
  const rawCity = str(sp.city).trim();
  const city = exploreCityKey(rawCity);
  const unknownCity = !!rawCity && !city; // a town we don't know: show "nothing found" rather than every shop
  const q = str(sp.q).slice(0, 60);
  const page = Math.max(1, Math.min(200, Number.parseInt(str(sp.page) || "1", 10) || 1));
  const [{ cards, total, pages }, cities] = await Promise.all([
    unknownCity ? { cards: [] as ExploreCard[], total: 0, pages: 1 } : getExplore(category, city, q, page),
    getExploreCities(),
  ]);
  const base = localePath(lang, "/explore");
  const href = (over: Record<string, string>) => {
    const qs = new URLSearchParams(Object.entries({ q, city, category, ...over }).filter(([, v]) => v));
    return `${base}${qs.size ? `?${qs}` : ""}`;
  };
  const cats = d.dash.categories;

  return (
    <>
      <ShopHeader t={t} lang={lang} path="/explore" />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <p className="rise text-sm font-bold uppercase tracking-wide text-ink/55">{p.eyebrow}</p>
        <h1 className="rise mt-1 text-3xl font-extrabold tracking-[-0.03em] md:text-4xl" style={{ "--i": 1 } as CSSProperties}>
          {p.title}
        </h1>
        <p className="rise mt-2 max-w-2xl text-muted" style={{ "--i": 2 } as CSSProperties}>
          {p.body}
        </p>

        <form action={base} method="get" role="search" className="rise mt-6 flex flex-col gap-2 sm:flex-row" style={{ "--i": 3 } as CSSProperties}>
          {category && <input type="hidden" name="category" value={category} />}
          <label className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/40">
              <SearchIcon className="size-5" />
            </span>
            <input
              name="q"
              defaultValue={q}
              placeholder={t.exploreSearch}
              aria-label={t.exploreSearch}
              className="h-12 w-full rounded-full bg-white pl-12 pr-5 text-[16px] shadow-[var(--shadow-card)] ring-1 ring-ink/8 outline-none transition-shadow focus:ring-2 focus:ring-turmeric"
            />
          </label>
          <div className="flex gap-2">
            <select name="city" defaultValue={city} aria-label={t.exploreAllCities} className="h-12 min-w-0 flex-1 rounded-full bg-white px-4 text-[15px] font-medium shadow-[var(--shadow-card)] ring-1 ring-ink/8 sm:w-44 sm:flex-none">
              <option value="">{t.exploreAllCities}</option>
              {cities.map((c) => (
                <option key={c.key} value={c.key}>
                  {cityName(c.key, lang)} ({c.count})
                </option>
              ))}
            </select>
            <button type="submit" className="press h-12 shrink-0 rounded-full bg-ink px-5 font-semibold text-white">
              {t.exploreFilter}
            </button>
          </div>
        </form>

        <nav aria-label={t.exploreFilter} className="-mx-4 mt-4 overflow-x-auto px-4 [scrollbar-width:none]">
          <ul className="flex gap-2 whitespace-nowrap">
            {[{ v: "", label: t.exploreAll }, ...CATEGORIES.map((c) => ({ v: c as string, label: cats[c] }))].map((c) => (
              <li key={c.v || "all"}>
                <Link
                  href={href({ category: c.v, page: "" })}
                  prefetch={false}
                  aria-current={c.v === category ? "true" : undefined}
                  className={`press inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ring-1 ${c.v === category ? "bg-ink text-white ring-ink" : "bg-white text-ink/75 ring-ink/10 hover:text-ink"}`}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <p data-testid="explore-count" className="mt-5 text-sm text-muted">
          {total === 1 ? t.exploreCountOne : fill(t.exploreCount, { count: total })}
        </p>
        {cards.length === 0 ? (
          <div className="rise mt-3 rounded-3xl bg-white px-5 py-12 text-center ring-1 ring-ink/5">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-bg text-ink/40" aria-hidden>
              <SearchIcon className="size-7" />
            </span>
            <p className="mt-4 font-bold">{t.exploreNone}</p>
            <p className="mt-1 text-sm text-muted">{t.exploreNoneSub}</p>
            {(q || rawCity || category) && (
              <Link href={base} prefetch={false} className="press mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white">
                {t.exploreClear}
              </Link>
            )}
          </div>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="explore-grid">
            {cards.map((s, i) => (
              <li key={s.slug} className="min-w-0">
                <Card s={s} lang={lang} index={i} catLabel={cats[s.category as keyof typeof cats] ?? ""} itemsLabel={s.items === 1 ? t.itemCountOne : fill(t.itemCount, { count: s.items })} />
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <nav aria-label={fill(t.explorePage, { page, pages })} className="mt-6 flex items-center justify-center gap-3 text-sm">
            {page > 1 && (
              <Link href={href({ page: String(page - 1) })} prefetch={false} className="press rounded-full bg-white px-4 py-2 font-semibold ring-1 ring-ink/10">
                ← {t.explorePrev}
              </Link>
            )}
            <span className="text-muted">{fill(t.explorePage, { page, pages })}</span>
            {page < pages && (
              <Link href={href({ page: String(page + 1) })} prefetch={false} className="press rounded-full bg-white px-4 py-2 font-semibold ring-1 ring-ink/10">
                {t.exploreNext} →
              </Link>
            )}
          </nav>
        )}
      </main>
      <ShopFooter t={t} lang={lang} />
    </>
  );
}
