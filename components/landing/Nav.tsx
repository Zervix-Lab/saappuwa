import Link from "next/link";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { PillLink } from "@/components/ui/PillLink";
import { localePath, type Dict, type Locale } from "@/lib/i18n";
import { Wordmark } from "./Wordmark";

/**
 * Floating glass pill nav (server component, no scroll JS).
 * Blur is dropped in the LOW preset (see .nav-glass in globals.css).
 */
export function Nav({ t, lang }: { t: Dict; lang: Locale }) {
  return (
    <header className="fixed inset-x-0 top-3 z-40 px-3 sm:top-4 sm:px-5">
      <nav
        aria-label={t.nav.main}
        className="nav-glass mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full bg-white/75 pl-4 pr-1.5 shadow-[0_10px_30px_-14px_rgb(15_23_42/0.35)] ring-1 ring-ink/5 backdrop-blur-xl min-[380px]:pl-5 min-[380px]:pr-2 sm:h-16 sm:pl-6"
      >
        <Link
          href={localePath(lang)}
          prefetch={false}
          aria-label={t.nav.home}
          className="press inline-flex min-h-11 items-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
        >
          <Wordmark className="text-[1.3rem] min-[380px]:text-[1.45rem] sm:text-[1.6rem]" />
        </Link>
        <div className="flex items-center gap-0.5 sm:gap-2">
          {/* on phones the hero's "explore" button covers this; space goes to the language menu */}
          <Link
            href={localePath(lang, "/explore")}
            prefetch={false}
            className="hidden rounded-full px-3 py-2 text-[15px] font-semibold text-ink/80 outline-none hover:text-ink focus-visible:ring-4 focus-visible:ring-turmeric/60 sm:inline-flex sm:px-4"
          >
            {t.nav.explore}
          </Link>
          <Link
            href={`${localePath(lang)}#pricing`}
            prefetch={false}
            className="hidden rounded-full px-3 py-2 text-[15px] font-semibold text-ink/80 outline-none hover:text-ink focus-visible:ring-4 focus-visible:ring-turmeric/60 md:inline-flex md:px-4"
          >
            {t.nav.packages}
          </Link>
          <LanguageSwitcher lang={lang} label={t.nav.language} />
          <PillLink href={localePath(lang, "/register")} size="sm" className="whitespace-nowrap max-[379px]:px-3">
            {t.nav.register}
          </PillLink>
        </div>
      </nav>
    </header>
  );
}
