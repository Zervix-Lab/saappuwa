import { choosePlanAction } from "@/app/[lang]/dashboard/actions";
import { fill, type Dict, type Locale } from "@/lib/i18n";
import { savingsPct, type PublicPlan } from "@/lib/services/billing";
import { formatRs } from "@/lib/whatsapp";

type T = Dict["dash"]["billing"];

/** Localized name for known plans ("Starter" → "ආරම්භක"); admin-made plans keep their own name. */
export const planLabel = (plan: { name: string; durationDays?: number }, t: T) => (t.planNames as Record<string, string>)[plan.name] ?? plan.name;

const Tick = ({ dark }: { dark: boolean }) => (
  <span className={`mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full ${dark ? "bg-wa text-ink" : "bg-wa/15 text-wa-dark"}`} aria-hidden>
    <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 4.5 4.5L19 7" />
    </svg>
  </span>
);

/**
 * Plan choice: each card is a tiny form (server action), so it works before any JS loads.
 * The featured card is dark: the package picked at sign-up, else the middle one of three
 * equal-length packages ("most popular"), else the best saving.
 */
export function PlanCards({ plans, t, lang, preferredId }: { plans: PublicPlan[]; t: T; lang: Locale; preferredId?: string | null }) {
  const best = plans.reduce<PublicPlan | null>((b, p) => (!b || savingsPct(p, plans) > savingsPct(b, plans) ? p : b), null);
  const noSavings = plans.every((p) => savingsPct(p, plans) === 0);
  const popular = noSavings && plans.length === 3 ? plans[1] : null;
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {plans.map((plan) => {
        const save = savingsPct(plan, plans);
        const mine = preferredId === plan.id; // picked on the sign-up form
        const isPopular = popular?.id === plan.id;
        const featured = mine || (!preferredId && (isPopular || (!popular && best?.id === plan.id && save > 0)));
        return (
          <li
            key={plan.id}
            className={`relative flex flex-col rounded-3xl p-5 sm:p-6 ${
              featured ? "bg-ink text-white shadow-[0_28px_60px_-28px_rgb(11_13_18/0.85)]" : "bg-white shadow-[0_18px_40px_-30px_rgb(15_23_42/0.45)] ring-1 ring-ink/5"
            }`}
          >
            <div className="flex min-h-7 items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold tracking-[-0.02em]">{planLabel(plan, t)}</h3>
              {mine ? (
                <span data-testid="your-package" className="rounded-full bg-turmeric px-2.5 py-1 text-xs font-bold text-ink">
                  {t.yourChoice}
                </span>
              ) : isPopular && !preferredId ? (
                <span className="rounded-full bg-turmeric px-2.5 py-1 text-xs font-bold text-ink">{t.popular}</span>
              ) : (
                save > 0 && <span className="rounded-full bg-turmeric/25 px-2.5 py-1 text-xs font-bold text-ink">{fill(t.save, { pct: save })}</span>
              )}
            </div>
            <p className="mt-3 text-[2.1rem] font-extrabold leading-none tracking-[-0.04em]">Rs. {formatRs(plan.priceLKR)}</p>
            <p className={`mt-1.5 text-sm ${featured ? "text-white/65" : "text-muted"}`}>{fill(t.forDays, { days: plan.durationDays })}</p>
            <ul className="mt-5 space-y-2.5 text-sm font-medium">
              <li className="flex gap-2.5">
                <Tick dark={featured} /> {fill(t.upToItems, { n: plan.maxItems })}
              </li>
              <li className="flex gap-2.5">
                <Tick dark={featured} /> {fill(t.days, { n: plan.durationDays })}
              </li>
              {/* Admin-written features are English text; derived facts above are translated. */}
              {lang === "en" &&
                plan.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Tick dark={featured} /> {f}
                  </li>
                ))}
            </ul>
            <form action={choosePlanAction.bind(null, lang, plan.id)} className="mt-auto pt-6">
              <button
                type="submit"
                data-testid={`choose-${plan.durationDays}`}
                data-plan={plan.name}
                className={`inline-flex h-12 w-full items-center justify-center rounded-full text-[15px] font-semibold transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60 ${
                  featured ? "bg-white text-ink" : "bg-ink text-white"
                }`}
              >
                {t.choose}
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
