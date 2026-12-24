import Link from "next/link";
import { Footer } from "@/components/landing/Footer";
import { Nav } from "@/components/landing/Nav";
import { Reveal } from "@/components/landing/Reveal";
import { GO_LIVE_HOURS } from "@/lib/constants";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { ArrowRight } from "./Icons";
import { PillLink } from "./PillLink";

/** Line icons for the four values (stroke paths, 24×24). */
const VALUE_ICONS = [
  "M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z", // simple: spark
  "M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z", // place
  "M4 7h16M4 12h10M4 17h6M17 14l2 2 3-4", // clear list
  "M12 3l8 4v5c0 4.4-3.2 7.8-8 9-4.8-1.2-8-4.6-8-9V7zM9.5 12l2 2 3.5-4", // yours: shield
];

/** About: a short story, a few true facts, what we care about, how it works, and who builds it. Server component, no JS. */
export function AboutPage({ lang: raw }: { lang: string }) {
  const lang = asLocale(raw);
  const t = getDict(lang);
  const a = t.pages.about;
  const facts = ["2", "3", `${GO_LIVE_HOURS}h`, "0"];
  return (
    <>
      <Nav t={t} lang={lang} />
      <main>
        {/* hero */}
        <section className="studio-bg relative overflow-hidden px-5 pb-20 pt-32 md:pb-28 md:pt-40">
          <div aria-hidden className="tunnel pointer-events-none absolute left-1/2 top-[48%] hidden w-[1000px] -translate-x-1/2 -translate-y-1/2 opacity-60 lg:grid">
            {[1, 0.78, 0.56].map((s) => (
              <span key={s} className="tunnel-ring" style={{ scale: String(s) }} />
            ))}
          </div>
          <div className="relative mx-auto max-w-4xl text-center">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[13px] font-semibold text-muted shadow-[0_6px_20px_-10px_rgb(15_23_42/0.3)] ring-1 ring-ink/5">
              <span lang="si" className="font-sinhala font-bold text-ink">
                සාප්පුව
              </span>
              <span className="h-3 w-px bg-ink/15" />
              {a.kicker}
            </p>
            <h1 className="mt-6 text-[clamp(2.2rem,8vw,4.6rem)] font-extrabold leading-[1] tracking-[-0.05em]">{a.headline}</h1>
            <p className="mx-auto mt-6 max-w-2xl text-[clamp(1rem,2.4vw,1.15rem)] leading-relaxed text-muted">{a.body}</p>
          </div>
        </section>

        {/* story */}
        <section className="cv-auto bg-white px-5 py-20 [--cv-h:560px] md:py-28">
          <Reveal className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <h2 className="text-center text-[clamp(1.9rem,6vw,3.2rem)] font-extrabold leading-[1.02] tracking-[-0.045em] lg:text-left">{a.storyTitle}</h2>
            <div className="space-y-5 text-center text-[clamp(1.02rem,2.2vw,1.2rem)] leading-relaxed text-ink/80 lg:text-left">
              {a.story.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p className="inline-flex max-w-full items-center gap-2 rounded-full bg-bg px-4 py-2 text-[15px] font-bold text-ink">
                <span className="size-2.5 shrink-0 rounded-full bg-wa" aria-hidden />
                <span className="truncate">
                  <span className="text-muted">saappuwa.com/</span>kamala-cakes
                </span>
              </p>
            </div>
          </Reveal>
        </section>

        {/* facts (all true: no made-up numbers) */}
        <section className="cv-auto bg-white px-3 sm:px-5 [--cv-h:420px]">
          <Reveal className="mx-auto max-w-6xl rounded-[2rem] bg-ink px-5 py-12 text-white sm:rounded-[2.5rem] md:py-16">
            <ul className="mx-auto grid max-w-4xl grid-cols-2 gap-x-4 gap-y-10 text-center lg:grid-cols-4">
              {a.facts.map((label, i) => (
                <li key={label}>
                  <p className="text-[clamp(2.6rem,9vw,4rem)] font-extrabold leading-none tracking-[-0.05em] text-turmeric">{facts[i]}</p>
                  <p className="mx-auto mt-2 max-w-[11rem] text-sm leading-snug text-white/70">{label}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        {/* what we care about */}
        <section className="cv-auto bg-white px-5 py-20 [--cv-h:760px] md:py-28">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-[clamp(1.9rem,6vw,3.2rem)] font-extrabold leading-[1.02] tracking-[-0.045em] md:text-left">{a.valuesTitle}</h2>
            <Reveal className="mt-10">
              <ul className="grid gap-4 sm:grid-cols-2">
                {a.values.map((v, i) => (
                  <li key={v.title} className="flex gap-4 rounded-[1.75rem] bg-bg p-6 ring-1 ring-ink/5 sm:p-7">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-ink shadow-[0_10px_24px_-14px_rgb(15_23_42/0.45)]" aria-hidden>
                      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                        <path d={VALUE_ICONS[i]} />
                      </svg>
                    </span>
                    <div>
                      <h3 className="text-xl font-bold tracking-[-0.03em]">{v.title}</h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{v.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* how it works: the same three steps as the landing page */}
        <section className="cv-auto bg-bg px-5 py-20 [--cv-h:640px] md:py-28">
          <div className="mx-auto max-w-5xl">
            <p className="text-center text-sm font-semibold text-muted">{t.how.eyebrow}</p>
            <h2 className="mx-auto mt-2 max-w-3xl text-center text-[clamp(1.9rem,6vw,3.2rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
              {t.how.h2a} <span className="text-muted">{t.how.h2b}</span>
            </h2>
            <Reveal className="mt-10">
              <ol className="grid gap-4 md:grid-cols-3">
                {t.how.steps.map((s, i) => (
                  <li key={s.title} className="rounded-[1.75rem] bg-white p-6 shadow-[0_18px_40px_-30px_rgb(15_23_42/0.4)] ring-1 ring-ink/5 sm:p-7">
                    <span className="grid size-10 place-items-center rounded-full bg-ink text-sm font-bold text-white" aria-hidden>
                      {i + 1}
                    </span>
                    <h3 className="mt-5 text-xl font-bold tracking-[-0.03em]">{s.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{s.body}</p>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>

        {/* built by + call to action */}
        <section className="cv-auto bg-white px-3 pb-3 pt-3 [--cv-h:560px] sm:px-5 sm:pb-5">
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
            <div className="mx-auto mt-12 max-w-md border-t border-white/10 pt-8">
              <p className="text-lg font-bold">{a.builtTitle}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-white/65">{a.builtBody}</p>
              <Link href={localePath(lang, "/contact")} prefetch={false} className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60">
                {a.sayHello} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer t={t} lang={lang} />
    </>
  );
}
