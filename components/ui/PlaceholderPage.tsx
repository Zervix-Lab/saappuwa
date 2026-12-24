import { Footer } from "@/components/landing/Footer";
import { Nav } from "@/components/landing/Nav";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale, type PageKey } from "@/lib/i18n/meta";
import { ArrowLeft, ArrowRight } from "./Icons";
import { PillLink } from "./PillLink";

type PlaceholderPageProps = {
  lang: string;
  page: PageKey;
  children?: React.ReactNode;
};

/** One line-icon per info page (stroke paths, 24×24). */
const ICON: Partial<Record<PageKey, string>> = {
  about: "M4 9.5 5.5 4h13L20 9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12.5V20h13v-7.5M10 20v-4.5h4V20",
  contact: "M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5",
  terms: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 15.5h5",
  privacy: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9.5 12l2 2 3.5-4",
};

/**
 * Inner info pages (about, contact, terms, privacy), fully translated (strings in
 * lib/i18n → pages). Studio hero with an icon badge, optional content from the
 * dictionary (About: three feature cards), and a closing call-to-action.
 */
export function PlaceholderPage({ lang: raw, page, children }: PlaceholderPageProps) {
  const lang = asLocale(raw);
  const t = getDict(lang);
  const p = t.pages[page];
  return (
    <>
      <Nav t={t} lang={lang} />
      <main>
        <section className="studio-bg relative overflow-hidden px-5 pb-20 pt-32 md:pb-28 md:pt-40">
          {/* static light rings (decorative, desktop) */}
          <div aria-hidden className="tunnel pointer-events-none absolute left-1/2 top-[48%] hidden w-[1000px] -translate-x-1/2 -translate-y-1/2 opacity-60 lg:grid">
            {[1, 0.78, 0.56].map((s) => (
              <span key={s} className="tunnel-ring" style={{ scale: String(s) }} />
            ))}
          </div>
          <div className="relative mx-auto max-w-3xl text-center md:text-left">
            {ICON[page] && (
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-ink shadow-[0_14px_30px_-16px_rgb(15_23_42/0.5)] ring-1 ring-ink/5 md:mx-0" aria-hidden>
                <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d={ICON[page]} />
                </svg>
              </span>
            )}
            <p className="mt-6 text-sm font-semibold text-muted">{p.eyebrow}</p>
            <h1 className="mt-2 text-[clamp(2.4rem,9vw,4.5rem)] font-extrabold leading-[0.98] tracking-[-0.05em]">{p.title}</h1>
            <p className="mx-auto mt-5 max-w-xl text-[clamp(1rem,2.4vw,1.1rem)] leading-relaxed text-muted md:mx-0">{p.body}</p>
            {children}
            <div className="mt-9">
              <PillLink href={localePath(lang)} variant="light">
                <ArrowLeft className="size-4" /> {t.pages.back}
              </PillLink>
            </div>
          </div>
        </section>

        {/* closing call-to-action (dark panel, same as the landing page) */}
        <section className="bg-white px-3 pb-3 sm:px-5 sm:pb-5">
          <div className="mx-auto max-w-6xl rounded-[2rem] bg-ink px-5 py-14 text-center text-white sm:rounded-[2.5rem] md:py-20">
            <h2 className="mx-auto max-w-2xl text-[clamp(1.7rem,6vw,3rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">{t.pages.cta}</h2>
            <div className="mx-auto mt-8 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
              <PillLink href={localePath(lang, "/register")} size="lg" variant="light" sub={t.hero.primarySub}>
                {t.hero.primary} <ArrowRight className="size-4" />
              </PillLink>
              <PillLink href={localePath(lang, "/explore")} size="lg" variant="ghost-dark" sub={t.hero.secondarySub}>
                {t.hero.secondary}
              </PillLink>
            </div>
          </div>
        </section>
      </main>
      <Footer t={t} lang={lang} />
    </>
  );
}
