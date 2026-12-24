import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Wordmark } from "@/components/landing/Wordmark";
import { ArrowRight, StoreIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { LOCALE_SHORT, LOCALES, localePath, type Dict, type Locale } from "@/lib/i18n";

type T = Dict["shop"];

/**
 * Header for public shop pages: brand + EN/සිං links that keep the page.
 * Sticky; a soft shadow fades in once the page scrolls (.hdr, CSS only).
 */
export function ShopHeader({ t, lang, path, banner }: { t: T; lang: Locale; path: string; banner?: ReactNode }) {
  return (
    <header className="hdr glass-bar border-b border-line/80">
      {banner}
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href={localePath(lang)} prefetch={false} aria-label={t.home} className="press inline-flex min-h-11 items-center rounded-lg">
          <Wordmark className="text-xl" />
        </Link>
        <nav aria-label={t.language} className="flex rounded-full bg-ink/5 p-0.5">
          {LOCALES.map((l) => (
            <a
              key={l}
              href={localePath(l, path)}
              hrefLang={l}
              lang={l}
              data-set-lang={l}
              aria-current={l === lang ? "true" : undefined}
              className={`press inline-flex min-h-9 items-center rounded-full px-3.5 text-xs font-bold ${l === lang ? "bg-white text-ink shadow-[0_2px_8px_-2px_rgb(15_23_42/0.25)]" : "text-ink/60 hover:text-ink"}`}
            >
              {LOCALE_SHORT[l]}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

/** "Get your own shop" footer: every shop page is also Saappuwa's best ad. */
/** `stickyBar`: leave room for the item page's fixed order bar on phones. */
export function ShopFooter({ t, lang, stickyBar }: { t: T; lang: Locale; stickyBar?: boolean }) {
  return (
    <footer className={`mt-14 px-4 ${stickyBar ? "pb-28 md:pb-10" : "pb-10"}`}>
      <div className="reveal mx-auto max-w-5xl">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-8 text-center text-white sm:px-10 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-turmeric/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 -left-10 size-56 rounded-full bg-wa/15 blur-3xl" aria-hidden />
          <span className="relative mx-auto grid size-12 place-items-center rounded-2xl bg-white/10 text-turmeric" aria-hidden>
            <WhatsAppIcon className="size-6" />
          </span>
          <p className="relative mt-4 text-balance text-lg font-bold leading-snug sm:text-xl">{t.ownCta}</p>
          <Link
            href={localePath(lang, "/register")}
            prefetch={false}
            className="press relative mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-turmeric px-6 text-[15px] font-bold text-ink shadow-[0_14px_30px_-14px_rgb(245_183_0/0.9)]"
          >
            {t.startOwn}
            <ArrowRight className="size-4" />
          </Link>
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          <Wordmark className="text-sm" /> · {t.madeWith}
        </p>
      </div>
    </footer>
  );
}

/** No display class: callers add `flex` / `inline-flex` / `hidden md:inline-flex`. */
export const waBtnCls =
  "press h-13 items-center justify-center gap-2 rounded-full bg-wa px-6 text-[16px] font-bold text-ink shadow-[0_14px_30px_-14px_rgb(37_211_102/0.95)] transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-wa/40";

export function WaLabel({ children }: { children: ReactNode }) {
  return (
    <>
      <WhatsAppIcon className="size-5" />
      {children}
    </>
  );
}

/** Closed / suspended / draft shops: nothing about the shop is shown. */
export function ClosedShop({ t, lang, title, sub }: { t: T; lang: Locale; title: string; sub: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="pop mx-auto grid size-24 place-items-center rounded-[2rem] bg-white text-ink/70 shadow-[var(--shadow-card)] ring-1 ring-ink/5" aria-hidden>
        <StoreIcon className="size-11" />
      </div>
      <h1 className="rise mt-6 text-2xl font-extrabold tracking-[-0.03em]" style={{ "--i": 1 } as CSSProperties}>
        {title}
      </h1>
      <p className="rise mt-2 text-muted" style={{ "--i": 2 } as CSSProperties}>
        {sub}
      </p>
      <div className="rise mt-7 flex flex-col items-center gap-3" style={{ "--i": 3 } as CSSProperties}>
        <Link href={localePath(lang, "/explore")} prefetch={false} className="press inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-semibold text-white">
          {t.explore}
          <ArrowRight className="size-4" />
        </Link>
        <Link href={localePath(lang, "/register")} prefetch={false} className="press inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold text-ink/70 hover:text-ink">
          {t.startOwn}
        </Link>
      </div>
    </div>
  );
}
