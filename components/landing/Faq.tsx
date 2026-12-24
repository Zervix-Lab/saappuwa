import type { Dict } from "@/lib/i18n";
import { Reveal } from "./Reveal";

/** FAQ with native <details>: no JS, keyboard and screen-reader friendly. */
export function Faq({ t }: { t: Dict }) {
  const f = t.faq;
  return (
    <section className="cv-auto bg-bg px-5 py-24 [--cv-h:760px] md:py-32">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <Reveal className="text-center lg:text-left">
          <p className="text-sm font-semibold text-muted">{f.eyebrow}</p>
          <h2 className="mt-2 text-[clamp(1.9rem,6.5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
            {f.h2a} <span className="text-muted">{f.h2b}</span>
          </h2>
        </Reveal>

        <Reveal className="space-y-3">
          {f.items.map((it) => (
            <div key={it.q}>
              <details className="group lift rounded-[1.5rem] bg-white shadow-[0_18px_40px_-30px_rgb(15_23_42/0.4)] ring-1 ring-ink/5 open:shadow-[0_26px_50px_-30px_rgb(15_23_42/0.5)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[1.5rem] px-5 py-5 text-left text-[17px] font-bold tracking-[-0.02em] outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60 sm:px-6 [&::-webkit-details-marker]:hidden">
                  {it.q}
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-bg transition-[rotate,background-color] duration-200 group-open:rotate-45 group-open:bg-ink group-open:text-white" aria-hidden>
                    <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-2 [stroke-linecap:round]">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                </summary>
                <p className="rise px-5 pb-5 text-[15px] leading-relaxed text-muted sm:px-6">{it.a}</p>
              </details>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
