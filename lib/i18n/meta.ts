import type { Metadata } from "next";
import { getDict, isLocale, localePath, type Dict, type Locale } from ".";

export type PageKey = Exclude<keyof Dict["pages"], "back" | "cta">;

export const asLocale = (raw: string): Locale => (isLocale(raw) ? raw : "en");

/** Localized <title>, description, canonical + hreflang for an inner page. */
export function pageMetadata(rawLang: string, key: PageKey): Metadata {
  const lang = asLocale(rawLang);
  const p = getDict(lang).pages[key];
  const path = `/${key}`;
  return {
    title: p.metaTitle,
    description: p.metaDesc,
    alternates: {
      canonical: localePath(lang, path),
      languages: { en: path, si: `/si${path}`, "x-default": path },
    },
  };
}
