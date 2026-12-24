"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { createStallAction } from "@/app/[lang]/dashboard/actions";
import { cityName, isCityKey } from "@/lib/cities";
import { CATEGORIES } from "@/lib/constants";
import type { Dict } from "@/lib/i18n";
import { localePath, type Locale } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/fill";
import { normalizeLkMobile } from "@/lib/phone";
import { slugify } from "@/lib/slug-core";
import { CityPicker } from "./CityPicker";
import { SingleImageUpload } from "./ImageUpload";
import { errText } from "./errors";
import { SlugField, type SlugState } from "./SlugField";
import { cldUrl } from "@/lib/cld-url";
import { Alert, btnPrimary, btnSecondary, cardCls, Field, inputCls, Spinner } from "./ui";

type T = Dict["dash"];
const STEPS = ["name", "slug", "whatsapp", "where", "logo"] as const;
type Step = (typeof STEPS)[number];

/** name → link → WhatsApp → category/city → logo. One question per screen (phones). */
export function OnboardingWizard({ t, lang, presetSlug, presetWhatsapp }: { t: T; lang: Locale; presetSlug?: string; presetWhatsapp?: string }) {
  const o = t.onboarding;
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState(presetSlug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!presetSlug);
  const [slugState, setSlugState] = useState<SlugState>("idle");
  const [whatsapp, setWhatsapp] = useState(presetWhatsapp ?? ""); // the mobile number given at sign-up
  const [category, setCategory] = useState<string>("");
  const [city, setCity] = useState("");
  const [logo, setLogo] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const current: Step = STEPS[step];
  const valid: Record<Step, boolean> = {
    name: name.trim().length >= 2,
    slug: slugState === "ok",
    whatsapp: !!normalizeLkMobile(whatsapp),
    where: !!category && isCityKey(city),
    logo: true,
  };

  function next(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!valid[current]) {
      if (current === "whatsapp") setError(t.errors.whatsapp_invalid);
      return;
    }
    if (current === "name" && !slugTouched) setSlug(slugify(name));
    if (step < STEPS.length - 1) return setStep(step + 1);

    start(async () => {
      const r = await createStallAction({ name, slug, whatsapp, category, city, logoPublicId: logo, coverPublicId: cover });
      if (r.ok || r.error === "already_has_stall") {
        // Next: choose a package and pay (step 3 of the sign-up flow).
        router.replace(localePath(lang, "/dashboard/go-live"));
        router.refresh();
        return;
      }
      setError(errText(t.errors, r.error));
      const back = r.field === "slug" || r.error.startsWith("slug") ? 1 : r.field === "whatsapp" ? 2 : r.field === "name" ? 0 : -1;
      if (back >= 0) setStep(back);
    });
  }

  const catLabel = category ? t.categories[category as keyof typeof t.categories] : "";
  const link = `saappuwa.com/${slug || "your-shop"}`;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form onSubmit={next} className={`${cardCls} w-full !rounded-4xl !p-6 shadow-[0_30px_70px_-34px_rgb(15_23_42/0.45)] sm:!p-8`} noValidate>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted">{fill(o.step, { n: step + 1, total: STEPS.length })}</p>
          <div className="flex gap-1" aria-hidden>
            {STEPS.map((s, i) => (
              <span key={s} className={`h-1.5 rounded-full transition-[width] ${i === step ? "w-8 bg-ink" : i < step ? "w-4 bg-wa-dark" : "w-4 bg-ink/10"}`} />
            ))}
          </div>
        </div>
        {/* phones: the link being built, always visible */}
        <p className="mt-4 inline-flex max-w-full items-center gap-2 truncate rounded-full bg-bg px-3 py-1.5 text-xs font-semibold lg:hidden" data-testid="link-preview">
          <span className="size-2 shrink-0 rounded-full bg-wa" aria-hidden />
          <span className="truncate">{link}</span>
        </p>
        <h1 className="mt-4 text-[1.65rem] font-extrabold leading-tight tracking-[-0.03em]">{o.q[current]}</h1>

        <div className="mt-5 min-h-44">
          {current === "name" && (
            <Field id="ob-name" label={o.nameLabel} hint={o.nameHint}>
              <input id="ob-name" className={`${inputCls} py-3.5`} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={o.namePh} autoFocus autoComplete="organization" />
            </Field>
          )}
          {current === "slug" && (
            <div className="space-y-1.5">
              <label htmlFor="ob-slug" className="block text-[15px] font-semibold">
                {o.slugLabel}
              </label>
              <SlugField
                id="ob-slug"
                value={slug}
                onChange={(v) => {
                  setSlugTouched(true);
                  setSlug(v);
                }}
                onState={setSlugState}
                t={o}
                errors={t.errors}
                hint={o.slugHint}
              />
            </div>
          )}
          {current === "whatsapp" && (
            <Field id="ob-wa" label={o.whatsappLabel} hint={o.whatsappHint}>
              <input
                id="ob-wa"
                className={`${inputCls} py-3.5`}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder={o.whatsappPh}
                autoFocus
                aria-invalid={!!error}
              />
            </Field>
          )}
          {current === "where" && (
            <div className="space-y-5">
              <fieldset>
                <legend className="text-[15px] font-semibold">{o.categoryLabel}</legend>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORIES.map((c) => (
                    <label key={c} className="cursor-pointer">
                      <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="peer sr-only" />
                      <span className="flex h-12 items-center justify-center rounded-2xl bg-white px-3 text-center text-sm font-semibold text-ink/75 ring-1 ring-ink/12 transition-shadow hover:ring-ink/25 peer-checked:bg-ink peer-checked:text-white peer-checked:ring-ink peer-focus-visible:ring-4 peer-focus-visible:ring-turmeric/60">
                        {t.categories[c]}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field id="ob-city" label={o.cityLabel} hint={o.cityHint}>
                <CityPicker id="ob-city" value={city} onChange={setCity} lang={lang} placeholder={o.cityPh} className="py-3.5" />
              </Field>
            </div>
          )}
          {current === "logo" && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-[15px] font-semibold">{o.logoLabel}</p>
                <SingleImageUpload kind="logo" value={logo} onChange={setLogo} t={t.upload} label={o.logoLabel} />
                <p className="text-sm text-muted">{o.logoHint}</p>
              </div>
              <div className="space-y-2">
                <p className="text-[15px] font-semibold">{o.coverLabel}</p>
                <SingleImageUpload kind="cover" shape="wide" value={cover} onChange={setCover} t={t.upload} label={o.coverLabel} />
                <p className="text-sm text-muted">{o.coverHint}</p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4">
            <Alert>{error}</Alert>
          </div>
        )}

        <div className="mt-6 flex items-center gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(step - 1);
              }}
              className={`${btnSecondary} px-5`}
              disabled={pending}
            >
              {o.back}
            </button>
          )}
          <button type="submit" className={`${btnPrimary} h-14 flex-1 text-[16px]`} disabled={pending || (current !== "whatsapp" && !valid[current])}>
            {pending ? (
              <>
                <Spinner /> {o.creating}
              </>
            ) : step === STEPS.length - 1 ? (
              o.finish
            ) : (
              <>
                {o.next}
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </>
            )}
          </button>
        </div>
      </form>

      <ShopPreview o={o} name={name} link={link} meta={[catLabel, cityName(city, lang)].filter(Boolean).join(" · ")} logo={logo} cover={cover} />
    </div>
  );
}

/** Wide screens: the shop card updates as the seller types (no extra requests). */
function ShopPreview({ o, name, link, meta, logo, cover }: { o: T["onboarding"]; name: string; link: string; meta: string; logo: string | null; cover: string | null }) {
  const shown = name.trim() || o.previewName;
  return (
    <aside className="hidden lg:block" aria-label={o.preview}>
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
        <span className="size-2 rounded-full bg-wa" aria-hidden /> {o.preview}
      </p>
      <div className="rounded-[2.25rem] bg-ink p-2 shadow-[0_40px_70px_-30px_rgb(15_23_42/0.6)]">
        <div className="overflow-hidden rounded-[1.8rem] bg-bg">
          <div className="truncate bg-white px-4 py-2 text-center text-[11px] font-semibold text-muted" data-testid="preview-link">
            {link}
          </div>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
            <img src={cldUrl(cover, { w: 600, h: 200 })} alt="" className="h-20 w-full object-cover" data-testid="preview-cover" />
          ) : (
            <div className="h-20 bg-[linear-gradient(135deg,#F5B700,#FFD86B)]" />
          )}
          <div className="-mt-8 px-4">
            <div className="size-16 overflow-hidden rounded-2xl bg-white shadow ring-4 ring-white">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
                <img src={cldUrl(logo, { w: 128, h: 128 })} alt="" className="size-full object-cover" />
              ) : (
                <div className="grid size-full place-items-center bg-turmeric text-2xl font-extrabold">{shown.slice(0, 1).toUpperCase()}</div>
              )}
            </div>
            <p className="mt-2 truncate text-lg font-extrabold leading-tight" data-testid="preview-name">
              {shown}
            </p>
            <p className="min-h-4 truncate text-xs text-muted">{meta}</p>
          </div>
          <div className="mt-3 space-y-1.5 px-3">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl bg-white p-2">
                <span className="size-10 rounded-xl bg-ink/5" />
                <span className="h-2.5 flex-1 rounded-full bg-ink/8" />
              </div>
            ))}
            <p className="py-1 text-center text-[11px] text-muted">{o.previewItems}</p>
          </div>
          <div className="mx-3 mb-3 mt-1 flex h-10 items-center justify-center rounded-full bg-wa text-xs font-bold">{o.orderButton}</div>
        </div>
      </div>
    </aside>
  );
}
