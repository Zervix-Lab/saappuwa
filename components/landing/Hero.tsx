import type { CSSProperties } from "react";
import { PillLink } from "@/components/ui/PillLink";
import { ArrowRight, Check } from "@/components/ui/Icons";
import { localePath, type Dict, type Locale } from "@/lib/i18n";
import { AutoPause } from "./AutoPause";
import { HeroStage } from "./PhoneMockup";
import { Tunnel } from "./Tunnel";

const d = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/**
 * Hero = a "product video" set: silver studio, light tunnel flying forward,
 * the phone held in hands rising from the bottom edge, playing the order loop.
 * Server component. The h1 and sub-paragraph are painted at first paint and
 * only slide in (never start invisible): either can be the LCP element — in
 * Sinhala the paragraph is the largest text block.
 */
export function Hero({ t, lang }: { t: Dict; lang: Locale }) {
  return (
    <AutoPause className="studio-bg relative overflow-hidden">
      {/* soft fade into the white section below (no hard line under the hands) */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-16 bg-gradient-to-b from-transparent to-white md:h-20" />
      <section className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-end gap-4 px-5 pt-24 sm:pt-28 lg:min-h-[min(100svh,980px)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-6 lg:pt-24">
        <div className="relative z-10 pb-2 text-center lg:self-center lg:pb-24 lg:text-left">
          <p className="hero-up inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[13px] font-medium text-muted shadow-[0_6px_20px_-10px_rgb(15_23_42/0.3)] ring-1 ring-ink/5" style={d(0)}>
            <span lang="si" className="font-sinhala font-bold text-ink">
              සාප්පුව
            </span>
            <span className="h-3 w-px bg-ink/15" />
            {t.hero.by}
          </p>

          <h1 className="hero-rise mt-5 text-[clamp(2.6rem,10.5vw,5.4rem)] font-extrabold leading-[0.98] tracking-[-0.05em]" style={d(0.05)}>
            {t.hero.h1a}
            <br />
            {t.hero.h1b}{" "}
            <span className="bg-gradient-to-br from-[#1a1d24] via-[#5b6270] to-[#1a1d24] bg-clip-text text-transparent">
              {t.hero.h1c}
            </span>
          </h1>

          <p className="hero-rise mx-auto mt-5 max-w-[34rem] text-[clamp(1rem,2.6vw,1.15rem)] leading-relaxed text-muted lg:mx-0" style={d(0.15)}>
            {t.hero.sub}
          </p>

          <div className="hero-up mx-auto mt-8 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center lg:justify-start" style={d(0.25)}>
            <PillLink href={localePath(lang, "/register")} size="lg" sub={t.hero.primarySub}>
              {t.hero.primary} <ArrowRight className="size-4" />
            </PillLink>
            <PillLink href={localePath(lang, "/explore")} size="lg" variant="light" sub={t.hero.secondarySub}>
              {t.hero.secondary}
            </PillLink>
          </div>

          <ul className="hero-up mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] font-medium text-muted lg:justify-start" style={d(0.35)}>
            {t.hero.perks.map((perk) => (
              <li key={perk} className="flex items-center gap-1.5">
                <span className="grid size-4 place-items-center rounded-full bg-wa/15 text-wa-dark">
                  <Check className="size-2.5" />
                </span>
                {perk}
              </li>
            ))}
          </ul>
        </div>

        {/* the set: tunnel behind, phone-in-hands in front, anchored to the bottom edge */}
        <div className="relative flex justify-center">
          <Tunnel className="left-1/2 top-[44%] aspect-[0.8] w-[230%] -translate-x-1/2 -translate-y-1/2" word="SAAPPUWA" />
          {/* no transform/opacity wrapper here: the photo's multiply blend must see the page */}
          <HeroStage t={t} />
        </div>
      </section>
    </AutoPause>
  );
}
