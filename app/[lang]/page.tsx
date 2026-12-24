import { notFound } from "next/navigation";
import { Categories } from "@/components/landing/Categories";
import { Faq } from "@/components/landing/Faq";
import { Features } from "@/components/landing/Features";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Intro } from "@/components/landing/Intro";
import { LinkDemo } from "@/components/landing/LinkDemo";
import { Nav } from "@/components/landing/Nav";
import { Pricing } from "@/components/landing/Pricing";
import { getDict, isLocale, localePath } from "@/lib/i18n";

/** One static page per language: / (English) and /si (Sinhala); see proxy.ts. */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <>
      {/* Loading screen: pure CSS, server-rendered, plays from first paint */}
      <Intro t={t} />
      <Nav t={t} lang={lang} />
      <main id="main">
        <Hero t={t} lang={lang} />
        <HowItWorks t={t} />
        <LinkDemo t={t.link} registerHref={localePath(lang, "/register")} />
        <Features t={t} />
        <Categories t={t} />
        <Pricing t={t} lang={lang} />
        <Faq t={t} />
        <FinalCta t={t} lang={lang} />
      </main>
      <Footer t={t} lang={lang} />
    </>
  );
}
