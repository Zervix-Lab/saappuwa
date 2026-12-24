import { PillLink } from "@/components/ui/PillLink";
import { ArrowRight } from "@/components/ui/Icons";
import { localePath, type Dict, type Locale } from "@/lib/i18n";
import { AutoPause } from "./AutoPause";
import { Reveal } from "./Reveal";
import { Tunnel } from "./Tunnel";

/** Dark "night studio" panel with its own light tunnel. */
export function FinalCta({ t, lang }: { t: Dict; lang: Locale }) {
  return (
    <section className="cv-auto bg-white px-3 pb-3 [--cv-h:640px] sm:px-5 sm:pb-5">
      <AutoPause className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-ink px-5 py-20 text-center text-white sm:rounded-[2.5rem] md:py-28">
        <Tunnel dark className="left-1/2 top-1/2 aspect-[0.8] w-[120%] -translate-x-1/2 -translate-y-1/2 md:w-[80%]" />
        <Reveal className="relative">
          <p lang={t.cta.kickerLang} className={`text-lg font-bold text-turmeric ${t.cta.kickerLang === "si" ? "font-sinhala" : ""}`}>
            {t.cta.kicker}
          </p>
          <h2 className="mx-auto mt-3 max-w-3xl text-[clamp(2.1rem,8vw,4.4rem)] font-extrabold leading-[0.98] tracking-[-0.05em]">
            {t.cta.h2}
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[clamp(1rem,2.4vw,1.1rem)] leading-relaxed text-white/65">
            {t.cta.body}
          </p>
          <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <PillLink href={localePath(lang, "/register")} size="lg" variant="light" sub={t.hero.primarySub}>
              {t.hero.primary} <ArrowRight className="size-4" />
            </PillLink>
            <PillLink href={localePath(lang, "/explore")} size="lg" variant="ghost-dark" sub={t.hero.secondarySub}>
              {t.hero.secondary}
            </PillLink>
          </div>
        </Reveal>
      </AutoPause>
    </section>
  );
}
