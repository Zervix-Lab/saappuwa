import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Wordmark } from "@/components/landing/Wordmark";
import { CakeIcon, ChocolateIcon, CupcakeIcon } from "@/components/ui/FoodIcons";
import { Check, WhatsAppIcon } from "@/components/ui/Icons";
import { fill, LOCALE_SHORT, LOCALES, localePath, type Dict, type Locale } from "@/lib/i18n";

type F = Dict["auth"]["flow"];

/**
 * Frame for register → confirm email → shop setup (and login / forgot):
 * studio background, top bar with language switch, optional progress steps,
 * and a brand panel on wide screens. Pure CSS: static rings, no animation,
 * no images, so it costs nothing on low-end phones.
 */
export function AuthShell({
  lang,
  t,
  path,
  step,
  aside,
  wide = false,
  children,
}: {
  lang: Locale;
  t: F;
  /** Current path without the locale prefix (for the EN/සිං links). */
  path: string;
  /** 0-based progress step (register 0, verify 1, onboarding 2), or undefined for login/forgot. */
  step?: number;
  aside?: ReactNode;
  /** Wider form column (onboarding with its own preview). */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="dash studio-bg relative min-h-svh overflow-hidden">
      {/* static light rings (desktop only, decorative) */}
      <div aria-hidden className="tunnel pointer-events-none absolute left-1/2 top-[38%] hidden w-[1100px] -translate-x-1/2 -translate-y-1/2 opacity-70 lg:grid">
        {[1, 0.78, 0.56].map((s) => (
          <span key={s} className="tunnel-ring" style={{ scale: String(s) }} />
        ))}
      </div>

      <header className="relative z-10 mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href={localePath(lang)} aria-label={t.home} className="press inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60">
          <Wordmark className="text-2xl" />
        </Link>
        <nav aria-label="Language" className="flex rounded-full bg-white/80 p-0.5 ring-1 ring-ink/5">
          {LOCALES.map((l) => (
            <a
              key={l}
              href={localePath(l, path)}
              hrefLang={l}
              lang={l}
              data-set-lang={l}
              aria-current={l === lang ? "true" : undefined}
              className={`press inline-flex min-h-9 items-center rounded-full px-3.5 text-xs font-semibold transition-colors ${l === lang ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}
            >
              {LOCALE_SHORT[l]}
            </a>
          ))}
        </nav>
      </header>

      <main className={`relative z-10 mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-start gap-10 px-4 pb-16 pt-2 sm:px-6 lg:pt-8 ${aside ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)]" : ""}`}>
        {aside && <aside className="rise hidden lg:block lg:pt-6" style={{ "--d": "80ms" } as CSSProperties}>{aside}</aside>}
        <section className={`mx-auto w-full ${wide ? "max-w-4xl" : "max-w-[500px]"}`}>
          {step !== undefined && <Stepper t={t} step={step} wide={wide} />}
          {children}
        </section>
      </main>
    </div>
  );
}

/** Account → Confirm email → Your shop → Go live. */
export function Stepper({ t, step, wide = false }: { t: F; step: number; wide?: boolean }) {
  return (
    <div className="mb-4">
      <p className="mb-2 text-xs font-semibold text-muted sm:hidden">
        {fill(t.stepOf, { n: step + 1, total: t.steps.length })} · <span className="text-ink">{t.steps[step]}</span>
      </p>
      <ol className="flex items-center gap-1.5" data-testid="stepper">
        {t.steps.map((label, i) => {
          const done = i < step;
          const now = i === step;
          const last = i === t.steps.length - 1;
          return (
            <li key={label} className={`flex items-center gap-2 ${last ? "shrink-0" : "min-w-0 flex-1"}`} aria-current={now ? "step" : undefined}>
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  done ? "bg-wa-dark text-white" : now ? "pop bg-ink text-white ring-4 ring-turmeric/50" : "bg-white text-ink/40 ring-1 ring-ink/10"
                }`}
              >
                {done ? <Check className="size-3" /> : i + 1}
              </span>
              {/* narrow column: only the current step has room for its name; the others are numbered */}
              <span className={`hidden shrink-0 whitespace-nowrap text-xs font-semibold ${now || wide ? "sm:block" : ""} ${now ? "text-ink" : "text-muted"}`}>{label}</span>
              {i < t.steps.length - 1 && <span className={`h-0.5 min-w-3 flex-1 rounded-full ${done ? "bg-wa-dark" : "bg-ink/10"}`} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export const authCard = "rise rounded-4xl bg-white p-6 shadow-[0_30px_70px_-34px_rgb(15_23_42/0.45)] ring-1 ring-ink/5 sm:p-8";

/** Wide-screen panel: the promise + a static sample shop (CSS + inline SVG icons only). */
export function BrandPanel({ t, step, back = false }: { t: F; step?: number; back?: boolean }) {
  const icons = [CupcakeIcon, CakeIcon, ChocolateIcon];
  const prices = ["2,400", "3,500", "1,200"];
  return (
    <div className="max-w-md">
      <h2 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.04em]">{back ? t.welcomeTitle : t.brandTitle}</h2>
      <p className="mt-4 text-[15px] leading-relaxed text-muted">{back ? t.welcomeSub : t.brandSub}</p>
      {step === undefined ? (
        <ul className="mt-6 space-y-3">
          {(back ? t.waiting : [t.b1, t.b2, t.b3]).map((b) => (
            <li key={b} className="flex items-start gap-3 text-[15px] font-medium">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-wa/20 text-wa-dark">
                <Check className="size-3" />
              </span>
              {b}
            </li>
          ))}
        </ul>
      ) : (
        /* the whole road ahead: what each of the 4 steps asks for */
        <ol className="mt-7" data-testid="roadmap">
          {t.steps.map((title, i) => {
            const now = i === step;
            const done = i < step;
            return (
              <li key={title} className="relative flex gap-4 pb-5 last:pb-0">
                {i < t.steps.length - 1 && <span aria-hidden className={`absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-0.5 rounded-full ${done ? "bg-wa-dark" : "bg-ink/10"}`} />}
                <span
                  className={`relative grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    done ? "bg-wa-dark text-white" : now ? "bg-ink text-white ring-4 ring-turmeric/50" : "bg-white text-ink/45 ring-1 ring-ink/10"
                  }`}
                >
                  {done ? <Check className="size-3.5" /> : i + 1}
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`text-[15px] font-bold ${now ? "text-ink" : "text-ink/70"}`}>{title}</span>
                    {now && <span className="rounded-full bg-turmeric px-2 py-0.5 text-xs font-bold text-ink">{t.here}</span>}
                  </span>
                  <span className="block text-sm leading-snug text-muted">{t.roadmap[i]}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {/* sample shop card */}
      <div aria-hidden className={`${step === undefined ? "mt-9" : "mt-8 hidden xl:block"} w-[300px] rotate-[-2deg] rounded-[2rem] bg-white p-3 shadow-[0_40px_70px_-30px_rgb(15_23_42/0.5)] ring-1 ring-ink/5`}>
        <div className="h-20 rounded-3xl bg-[linear-gradient(135deg,#F5B700,#FFD86B)]" />
        <div className="-mt-7 flex items-end gap-3 px-3">
          <span className="grid size-14 place-items-center rounded-2xl bg-white text-turmeric shadow ring-4 ring-white">
            <CupcakeIcon className="size-8" />
          </span>
          <div className="pb-1">
            <p className="text-[15px] font-bold leading-tight">{t.sampleName}</p>
            <p className="text-xs text-muted">{t.sampleMeta}</p>
          </div>
        </div>
        <ul className="mt-3 space-y-1.5 px-1">
          {t.sampleItems.map((name, i) => {
            const Icon = icons[i];
            return (
              <li key={name} className="flex items-center gap-3 rounded-2xl bg-bg px-3 py-2">
                <Icon className="size-6 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
                <span className="text-sm font-bold">Rs. {prices[i]}</span>
              </li>
            );
          })}
        </ul>
        <div className="mx-1 mb-1 mt-3 flex h-10 items-center justify-center gap-2 rounded-full bg-wa text-sm font-bold">
          <WhatsAppIcon className="size-4" /> {t.sampleOrder}
        </div>
      </div>
    </div>
  );
}
