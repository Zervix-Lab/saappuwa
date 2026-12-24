/** Locale constants only (no dictionaries): safe to import from proxy.ts. */
export const LOCALES = ["en", "si"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie that remembers an explicit language choice (read by proxy.ts). */
export const LANG_COOKIE = "saappuwa-lang";

export const LOCALE_NAMES: Record<Locale, string> = { en: "English", si: "සිංහල" };
export const LOCALE_SHORT: Record<Locale, string> = { en: "EN", si: "සිං" };

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);

/** English lives at the root (no prefix); Sinhala under /si. */
export const localePath = (l: Locale, path = "/") => (l === DEFAULT_LOCALE ? path : `/${l}${path === "/" ? "" : path}`);
