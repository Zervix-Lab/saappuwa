import type { Metadata } from "next";
import { localePath, type Locale } from "./i18n";
import { absoluteUrl } from "./site";

/** Shop/item page metadata: canonical + hreflang + OG/Twitter text (images come from opengraph-image.tsx). */
export function shopMetadata(opts: { lang: Locale; path: string; title: string; description: string; ogLocale: string; index: boolean }): Metadata {
  const { lang, path, title, description, ogLocale, index } = opts;
  return {
    title,
    description,
    alternates: { canonical: localePath(lang, path), languages: { en: path, si: `/si${path}`, "x-default": path } },
    openGraph: { type: "website", url: absoluteUrl(localePath(lang, path)), siteName: "Saappuwa", title, description, locale: ogLocale },
    twitter: { card: "summary_large_image", title, description },
    robots: index ? undefined : { index: false, follow: true },
  };
}

export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
