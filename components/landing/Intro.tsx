import type { CSSProperties } from "react";
import type { Dict } from "@/lib/i18n";
import { Tunnel } from "./Tunnel";

// Sinhala grapheme clusters (never split a vowel sign / hal kirima from its letter).
const SINHALA = ["සා", "ප්", "පු", "ව"] as const;

const anim = (value: string): CSSProperties => ({ animation: value });
const OUT = "cubic-bezier(.22,1,.36,1)";

/**
 * Loading screen (~2.1s, once per session). Pure CSS, server-rendered, so it
 * starts at first paint before any JS loads:
 *   0.0s light tunnel powers on (neon flicker) and flies forward
 *   0.4s සාප්පුව writes in · 1.2s → "Saappuwa." with a bounce
 *   2.0s the camera zooms through and the page appears
 * Skipped instantly by the boot script (seen / reduced motion / LOW preset);
 * tap or Esc skips it (handled by the boot script, works pre-hydration).
 *
 * Every element runs at most ONE compositable animation (transform/opacity):
 * pairs like "in" + "out" are split across nested spans, and the final
 * visibility:hidden is a separate zero-length step on the outer wrapper.
 * Mixing them on one element forced all intro animations onto the main thread.
 */
export function Intro({ t }: { t: Dict }) {
  return (
    <div data-intro-skip="" aria-hidden className="intro fixed inset-0 z-[70] cursor-pointer">
      <div className="intro-fade studio-bg absolute inset-0 grid place-items-center overflow-hidden">
      {/* overflow-hidden: clips the oversized tunnel so this animated layer stays screen-sized */}
      {/* Tunnel on tablet/desktop only: on phones the loading screen stays a
          clean silver card (lighter mobile version, no big glowing layers). */}
      <div className="absolute inset-0 hidden place-items-center overflow-hidden md:grid" style={anim("intro-power 0.9s linear backwards")}>
        <Tunnel className="h-[150vmax] w-[120vmax] [&_.tunnel-dash]:[animation-duration:1.6s]" />
      </div>

      <div className="relative grid place-items-center text-[clamp(46px,13.5vw,112px)]">
        <span lang="si" className="col-start-1 row-start-1 flex font-sinhala font-bold leading-none text-ink">
          {SINHALA.map((c, i) => (
            <span key={c} className="inline-block" style={anim("intro-out .25s ease-in 1.15s forwards")}>
              <span className="inline-block" style={anim(`intro-up .45s ${OUT} ${0.4 + i * 0.13}s both`)}>
                {c}
              </span>
            </span>
          ))}
        </span>
        <span
          className="col-start-1 row-start-1 font-extrabold leading-none tracking-[-0.055em] text-ink"
          style={anim("intro-pop .6s cubic-bezier(.34,1.56,.64,1) 1.22s both")}
        >
          Saappuwa<span className="text-turmeric">.</span>
        </span>
        <span className="absolute -bottom-[0.28em] h-[0.06em] w-[1.6em]" style={anim("fade-out .2s ease-in 1.15s forwards")}>
          <span className="block h-full w-full origin-left rounded-full bg-turmeric" style={anim(`intro-draw .45s ${OUT} .75s both`)} />
        </span>
      </div>

      <p
        className="absolute bottom-[14%] text-sm font-medium tracking-wide text-muted"
        style={anim(`fade-in .5s ease-out 1.4s both`)}
      >
        {t.intro.by}
      </p>
      <span className="absolute bottom-6 rounded-full bg-white/70 px-4 py-2 text-xs font-medium text-muted ring-1 ring-ink/5">
        {t.intro.skip}
      </span>
      </div>
    </div>
  );
}
