import { AutoPause } from "./AutoPause";
import type { Dict } from "@/lib/i18n";
import { Reveal } from "./Reveal";

const CATEGORIES = [
  { emoji: "🧁", tint: "from-[#FFE7D6] to-[#FFF6EE]", glow: "#FFB38A" },
  { emoji: "🧶", tint: "from-[#FFDDE2] to-[#FFF3F5]", glow: "#FF9DB0" },
  { emoji: "👗", tint: "from-[#E3E6FF] to-[#F5F6FF]", glow: "#A7B0FF" },
  { emoji: "🪴", tint: "from-[#D8F3EA] to-[#F1FBF7]", glow: "#8ADBB8" },
  { emoji: "🌶️", tint: "from-[#FFF0C2] to-[#FFFAEB]", glow: "#FFD36B" },
  { emoji: "🎭", tint: "from-[#E9E1FF] to-[#F7F3FF]", glow: "#C4AEFF" },
] as const;

/**
 * "Who it's for": phones swipe a snap row; from md the six cards sit in a grid
 * (3 × 2, then 6 × 1 on wide screens) so nothing is clipped. Hover lifts the
 * card and grows the emoji tile (transform only).
 */
export function Categories({ t }: { t: Dict }) {
  const c = t.cats;
  return (
    <section className="cv-auto bg-bg py-20 [--cv-h:720px] md:py-28">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="flex flex-col gap-4 text-center md:flex-row md:items-end md:justify-between md:text-left">
          <div>
            <p className="text-sm font-semibold text-muted">{c.eyebrow}</p>
            <h2 className="mx-auto mt-2 max-w-2xl text-[clamp(1.9rem,6.5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.045em] md:mx-0">
              {c.h2a} <span className="text-muted">{c.h2b}</span>
            </h2>
          </div>
          {/* tiny preview of the chips below: tells the reader "and many more" */}
          <ul className="hidden flex-wrap justify-end gap-1.5 md:flex md:max-w-xs" aria-hidden>
            {c.chips.slice(0, 4).map((chip) => (
              <li key={chip} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink/70 ring-1 ring-ink/5">
                {chip}
              </li>
            ))}
            <li className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">+{Math.max(0, c.chips.length - 4)}</li>
          </ul>
        </Reveal>
      </div>

      {/* phones: swipe (native scroll + snap, zero JS); md+: grid */}
      <ul
        aria-label={c.aria}
        className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-8 pt-2 [scroll-padding-inline:1.25rem] md:mx-auto md:grid md:max-w-6xl md:grid-cols-3 md:overflow-visible lg:grid-cols-6 lg:gap-3"
      >
        {CATEGORIES.map((cat, i) => (
          <li key={cat.emoji} className="shrink-0 snap-start md:min-w-0">
            <div
              className="group lift press flex h-56 w-[min(15.5rem,72vw)] flex-col justify-between rounded-[1.75rem] bg-white p-5 shadow-[0_24px_50px_-28px_rgb(15_23_42/0.4)] ring-1 ring-ink/5 md:h-full md:w-auto md:p-5 lg:p-4"
              style={{ "--glow": cat.glow } as React.CSSProperties}
            >
              <span
                className={`relative grid size-20 place-items-center rounded-[1.4rem] bg-gradient-to-br text-[2.6rem] shadow-[inset_0_1px_0_#fff] transition-transform duration-300 [transition-timing-function:var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-110 lg:size-16 lg:text-[2.1rem] ${cat.tint}`}
                aria-hidden
              >
                {cat.emoji}
                {/* soft colour halo, only painted on hover (opacity) */}
                <span className="pointer-events-none absolute -inset-2 -z-10 rounded-[1.8rem] bg-[var(--glow)] opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-50" />
              </span>
              <span className="lg:mt-6">
                <span className="block text-xl font-bold tracking-[-0.03em] lg:text-[17px]">{c.items[i].title}</span>
                <span className="mt-1 block text-sm text-muted lg:text-[13px] lg:leading-snug">{c.items[i].sub}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>

      {/* Auto-scrolling chips (CSS transform; off in LOW preset / reduced motion) */}
      <AutoPause className="marquee no-scrollbar mt-4 overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] md:mt-8">
        <div className="animate-marquee flex w-max">
          {[...c.chips, ...c.chips].map((chip, i) => (
            <span
              key={i}
              className="mr-3 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-medium text-ink/80 shadow-[0_6px_16px_-12px_rgb(15_23_42/0.5)] ring-1 ring-ink/5 transition-colors hover:bg-ink hover:text-white"
            >
              {chip}
            </span>
          ))}
        </div>
      </AutoPause>
    </section>
  );
}
