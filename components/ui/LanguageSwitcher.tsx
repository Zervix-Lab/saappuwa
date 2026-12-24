import { LOCALE_NAMES, LOCALE_SHORT, LOCALES, localePath, type Locale } from "@/lib/i18n/config";
import { Check } from "./Icons";

function Globe({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
}

/**
 * Language menu: native <details> + plain links, so it works with zero JS.
 * The boot script stores the choice (cookie, read by proxy.ts so "/" opens in
 * that language next time) and closes the menu on an outside tap.
 */
export function LanguageSwitcher({ lang, label }: { lang: Locale; label: string }) {
  return (
    <details className="lang-menu relative">
      <summary
        aria-label={`${LOCALE_SHORT[lang]} · ${label}`} // includes the visible text (WCAG 2.5.3)
        className="flex h-10 cursor-pointer list-none items-center gap-1 rounded-full px-2 text-[14px] min-[380px]:gap-1.5 min-[380px]:px-3 font-semibold text-ink/80 outline-none hover:text-ink focus-visible:ring-4 focus-visible:ring-turmeric/60 [&::-webkit-details-marker]:hidden"
      >
        <Globe className="size-4 max-[379px]:hidden" />
        <span lang={lang}>{LOCALE_SHORT[lang]}</span>
        <svg viewBox="0 0 24 24" className="lang-chevron size-3.5 transition-transform" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <ul className="absolute right-0 top-full z-50 mt-2 w-44 rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-16px_rgb(15_23_42/0.35)] ring-1 ring-ink/5">
        {LOCALES.map((l) => (
          <li key={l}>
            <a
              href={localePath(l)}
              hrefLang={l}
              lang={l}
              data-set-lang={l}
              aria-current={l === lang ? "true" : undefined}
              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-medium hover:bg-bg ${l === lang ? "text-ink" : "text-ink/75"}`}
            >
              {LOCALE_NAMES[l]}
              {l === lang && <Check className="size-4 text-wa-dark" />}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Inline list version for the footer. */
export function LanguageLinks({ lang, label }: { lang: Locale; label: string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {LOCALES.map((l) => (
        <a
          key={l}
          href={localePath(l)}
          hrefLang={l}
          lang={l}
          data-set-lang={l}
          aria-current={l === lang ? "true" : undefined}
          className={`inline-flex min-h-10 items-center rounded-full px-3.5 text-[14px] font-semibold ${l === lang ? "bg-ink text-white" : "bg-bg text-ink/80 hover:text-ink"}`}
        >
          {LOCALE_NAMES[l]}
        </a>
      ))}
    </nav>
  );
}
