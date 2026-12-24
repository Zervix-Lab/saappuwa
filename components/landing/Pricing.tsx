import { PillLink } from "@/components/ui/PillLink";
import { ArrowRight, Check } from "@/components/ui/Icons";
import { DEFAULT_PLANS, GO_LIVE_HOURS } from "@/lib/constants";
import { fill, localePath, type Dict, type Locale } from "@/lib/i18n";
import { Reveal } from "./Reveal";

const rs = (n: number) => n.toLocaleString("en-US");

const HOW_ICONS = [
  <path key="b" d="M3 10l9-6 9 6M5 10v8m4-8v8m6-8v8m4-8v8M3 20h18" />,
  <path key="c" d="M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />,
  <path key="r" d="M4 12a8 8 0 0113.7-5.6M20 12a8 8 0 01-13.7 5.6M18 3v4h-4M6 21v-4h4M5 5l14 14" />,
];

/** Packages: three monthly cards, the middle one featured. Static (prices from DEFAULT_PLANS). */
export function Pricing({ t, lang }: { t: Dict; lang: Locale }) {
  const p = t.price;
  const mid = 1; // Standard = "most popular"
  return (
    <section id="pricing" className="cv-auto scroll-mt-20 bg-white py-24 [--cv-h:900px] md:py-32">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="text-center">
          <p className="text-sm font-semibold text-muted">{p.eyebrow}</p>
          <h2 className="mx-auto mt-2 max-w-3xl text-[clamp(1.9rem,6.5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
            {p.h2a} <span className="text-muted">{p.h2b}</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[clamp(1rem,2.4vw,1.1rem)] leading-relaxed text-muted">{p.sub}</p>
        </Reveal>

        <Reveal className="mt-14">
        <ul className="mx-auto grid max-w-md gap-5 lg:max-w-none lg:grid-cols-3 lg:items-center">
          {DEFAULT_PLANS.map((plan, i) => {
            const featured = i === mid;
            const perks = [fill(p.items, { n: plan.maxItems }), ...p.included, ...(p.extra[i] ? [p.extra[i]] : [])];
            return (
              <li
                key={plan.name}
                className={`lift flex flex-col rounded-[2rem] p-7 sm:p-8 ${
                  featured
                    ? "bg-ink text-white shadow-[0_40px_80px_-36px_rgb(11_13_18/0.7)] lg:py-11"
                    : "bg-bg ring-1 ring-ink/5"
                }`}
              >
                {featured && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-turmeric px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.08em] text-ink shadow-[0_8px_20px_-8px_rgb(245_183_0/0.9)]">
                    {p.popular}
                  </span>
                )}
                <h3 className={`text-lg font-bold tracking-[-0.02em] ${featured ? "text-white/80" : "text-muted"}`}>{plan.name}</h3>
                <p className="mt-3 flex items-baseline gap-2">
                  <span className="text-[clamp(2.4rem,9vw,3.2rem)] font-extrabold leading-none tracking-[-0.05em]">
                    <span className="mr-1.5 text-[0.45em] font-bold tracking-normal opacity-60">{t.phone.rs}</span>
                    {rs(plan.priceLKR)}
                  </span>
                  <span className={`text-sm font-medium ${featured ? "text-white/60" : "text-muted"}`}>{p.month}</span>
                </p>

                <ul className="mt-7 space-y-3 text-[15px]">
                  {perks.map((perk, k) => (
                    <li key={perk} className="flex items-start gap-3">
                      <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${featured ? "bg-wa text-ink" : "bg-wa/15 text-wa-dark"}`}>
                        <Check className="size-3" />
                      </span>
                      <span className={k === 0 ? "font-bold" : featured ? "text-white/85" : "text-ink/85"}>{perk}</span>
                    </li>
                  ))}
                </ul>

                <PillLink
                  href={`${localePath(lang, "/register")}?pkg=${plan.priceLKR}`}
                  size="md"
                  variant={featured ? "light" : "dark"}
                  className="mt-8 w-full"
                >
                  {fill(p.choose, { name: plan.name })} <ArrowRight className="size-4" />
                </PillLink>
              </li>
            );
          })}
        </ul>
        </Reveal>

        <ul className="mx-auto mt-12 grid max-w-4xl gap-3 sm:grid-cols-3">
          {p.how.map((line, i) => (
            <li key={i} className="lift flex items-center gap-3 rounded-2xl bg-bg px-4 py-3.5 text-sm font-medium text-ink/85">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white shadow-[0_6px_16px_-10px_rgb(15_23_42/0.5)]" aria-hidden>
                <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-ink stroke-[1.7] [stroke-linecap:round] [stroke-linejoin:round]">
                  {HOW_ICONS[i]}
                </svg>
              </span>
              {fill(line, { hours: GO_LIVE_HOURS })}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
