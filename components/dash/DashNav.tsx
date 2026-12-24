"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALE_SHORT, LOCALES, localePath, type Locale } from "@/lib/i18n/config";

type NavT = { home: string; items: string; settings: string; billing: string; stats: string };

const ICONS = {
  home: "M3 11 12 4l9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  items: "M4 6h16M4 12h16M4 18h10",
  settings: "M4 9h16l-1.5-4.5h-13zM5 9v10h14V9M9 19v-5h6v5",
  billing: "M3 7h18v10H3zM3 11h18",
  stats: "M5 20V10M12 20V4M19 20v-7",
} as const;

/** Strip the locale prefix: "/si/dashboard/items" → "/dashboard/items". */
const basePath = (p: string) => p.replace(/^\/si(?=\/|$)/, "") || "/";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** ONE nav element: fixed bottom tab bar on phones (thumb reach), vertical list in the sidebar on wide screens. */
export function DashNav({ lang, t }: { lang: Locale; t: NavT }) {
  const path = basePath(usePathname());
  const links = [
    { key: "home", href: "/dashboard", active: path === "/dashboard" },
    { key: "items", href: "/dashboard/items", active: path.startsWith("/dashboard/items") },
    { key: "settings", href: "/dashboard/settings", active: path.startsWith("/dashboard/settings") },
    { key: "stats", href: "/dashboard/stats", active: path.startsWith("/dashboard/stats") },
    { key: "billing", href: "/dashboard/billing", active: path.startsWith("/dashboard/billing") },
  ] as const;

  return (
    <nav
      aria-label="Dashboard"
      className="glass-bar fixed inset-x-0 bottom-0 z-40 border-t border-line px-2 pb-[env(safe-area-inset-bottom)] lg:static lg:rounded-3xl lg:border-0 lg:bg-white lg:p-2 lg:shadow-[0_18px_40px_-28px_rgb(15_23_42/0.45)] lg:ring-1 lg:ring-ink/5 lg:backdrop-blur-none"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 lg:max-w-none lg:grid-cols-1 lg:gap-0.5">
        {links.map((l) => (
          <li key={l.key}>
            <Link
              href={localePath(lang, l.href)}
              aria-current={l.active ? "page" : undefined}
              className={`group relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors [@media(max-height:500px)]:h-12 lg:h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-3 lg:text-sm ${
                l.active ? "text-ink lg:bg-ink lg:text-white" : "text-ink/55 hover:text-ink lg:hover:bg-bg"
              }`}
            >
              {/* phones: active pill behind the icon */}
              <span className={`grid h-7 w-12 place-items-center rounded-full transition-[background-color,transform] duration-200 group-active:scale-90 lg:h-auto lg:w-auto lg:group-active:scale-100 ${l.active ? "pop bg-turmeric/30 lg:bg-transparent" : ""}`}>
                <Icon d={ICONS[l.key]} />
              </span>
              {t[l.key]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** EN / සිං toggle that keeps the current dashboard page. Full navigation (root layout changes). */
export function DashLangToggle({ lang }: { lang: Locale }) {
  const path = basePath(usePathname());
  return (
    <div className="flex rounded-full bg-bg p-0.5 ring-1 ring-ink/5">
      {LOCALES.map((l) => (
        <a
          key={l}
          href={localePath(l, path)}
          hrefLang={l}
          lang={l}
          data-set-lang={l}
          aria-current={l === lang ? "true" : undefined}
          className={`press inline-flex min-h-9 items-center rounded-full px-3 text-xs font-semibold transition-colors min-[360px]:px-3.5 ${l === lang ? "bg-white text-ink shadow-sm" : "text-ink/60 hover:text-ink"}`}
        >
          {LOCALE_SHORT[l]}
        </a>
      ))}
    </div>
  );
}
