import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Sinhala } from "next/font/google";
import { notFound } from "next/navigation";
import { BOOT_SCRIPT } from "@/lib/boot-script";
import { DEFAULT_LOCALE, getDict, isLocale, localePath, LOCALES } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import "../globals.css";

// Latin text everywhere (preloaded).
const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// The සාප්පුව brand mark + a few tags (landing, footer, About…): one weight. NOT preloaded:
// a 36KB high-priority download on every page (login, dashboard, shops…) delayed their
// first paint on slow networks. unicode-range means it still loads, on demand, on the pages that show it.
const sinhalaBrand = Noto_Sans_Sinhala({
  subsets: ["sinhala"],
  weight: ["700"],
  variable: "--font-noto-sinhala",
  display: "swap",
  preload: false,
});

// Body font for the Sinhala pages. Not preloaded: unicode-range means it only
// downloads on pages that contain Sinhala text.
// Sinhala: ONLY weight 400 here. Both Sinhala instances share the family name
// "Noto Sans Sinhala", so together they form one family (400 here + 700 from
// the brand font above). Requesting 400+700 in one call returns a 127KB
// variable file whose 700 face would override the 35KB brand file everywhere.
const sinhalaText = Noto_Sans_Sinhala({
  subsets: ["sinhala"],
  weight: ["400"],
  variable: "--font-si-text",
  display: "swap",
  preload: false,
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}
// No `dynamicParams = false` here: it would also apply to /[lang]/[slug] (shops
// are rendered on demand). Unknown languages still 404 via isLocale() below,
// and proxy.ts only ever routes to /en or /si.

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang);
  const url = localePath(lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.meta.title, template: "%s | Saappuwa" },
    description: t.meta.description,
    applicationName: "Saappuwa",
    authors: [{ name: "Zervix Lab" }],
    keywords: ["Sri Lanka", "online shop", "WhatsApp orders", "home bakers", "handmade", "thrift", "saappuwa", "kade"],
    alternates: {
      canonical: url,
      // hreflang: tells Google the three pages are the same content per language
      languages: { en: "/", si: "/si", "x-default": "/" },
    },
    openGraph: {
      type: "website",
      url: `${SITE_URL}${url === "/" ? "" : url}`,
      siteName: "Saappuwa",
      title: t.meta.title,
      description: t.meta.description,
      locale: t.meta.ogLocale,
    },
    twitter: { card: "summary_large_image", title: t.meta.title, description: t.meta.description },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EEF1F6",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html
      lang={lang === DEFAULT_LOCALE ? "en" : lang}
      className={`${sans.variable} ${sinhalaBrand.variable} ${sinhalaText.variable}`}
      // The boot script sets data-intro / data-lite before hydration.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
