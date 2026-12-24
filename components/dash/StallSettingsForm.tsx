"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { updateStallAction } from "@/app/[lang]/dashboard/actions";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { cityName, type Lang } from "@/lib/cities";
import { cldUrl } from "@/lib/cld-url";
import { readableOn } from "@/lib/color";
import { CATEGORIES } from "@/lib/constants";
import type { Dict } from "@/lib/i18n";
import { CityPicker } from "./CityPicker";
import { SingleImageUpload } from "./ImageUpload";
import { errText } from "./errors";
import { SlugField, type SlugState } from "./SlugField";
import { Alert, btnPrimary, cardCls, Field, inputCls, Spinner } from "./ui";

export type StallFormValues = {
  name: string;
  slug: string;
  bio: string;
  whatsapp: string; // display format "077 123 4567"
  category: string;
  city: string;
  accent: string;
  logoPublicId: string | null;
  coverPublicId: string | null;
};

export type PreviewItem = { id: string; name: string; price: number; cover: string | null };

const ACCENTS = ["#F5B700", "#E63946", "#2A9D8F", "#25D366", "#3A86FF", "#8338EC", "#FB5607", "#0B0D12"];
const BIO_MAX = 300;

const ICONS = {
  details: "M4 9h16l-1.5-4.5h-13zM5 9v10h14V9M9 19v-5h6v5",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  look: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5zM7.5 12h.01M10 7.5h.01M15 7.5h.01",
};

function SectionTitle({ icon, title, hint }: { icon: string | ReactNode; title: string; hint?: string }) {
  return (
    <div className="mb-4 flex items-start gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-turmeric/20" aria-hidden>
        {typeof icon === "string" ? (
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={icon} />
          </svg>
        ) : (
          icon
        )}
      </span>
      <span className="min-w-0 pt-1">
        <h2 className="text-[15px] font-bold leading-tight">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </span>
    </div>
  );
}

export function StallSettingsForm({ t, lang, initial, items = [] }: { t: Dict["dash"]; lang: Lang; initial: StallFormValues; items?: PreviewItem[] }) {
  const s = t.settings;
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [slugState, setSlugState] = useState<SlugState>("ok");
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string; field?: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof StallFormValues>(k: K, val: StallFormValues[K]) => {
    setStatus(null);
    setV((cur) => ({ ...cur, [k]: val }));
  };

  const slugChanging = v.slug !== saved.slug;
  const dirty = (Object.keys(v) as (keyof StallFormValues)[]).some((k) => v[k] !== saved[k]);
  const accentUp = v.accent.toUpperCase();
  const customAccent = !ACCENTS.includes(accentUp);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (slugChanging && slugState !== "ok") return;
    start(async () => {
      const r = await updateStallAction(v);
      if (r.ok) {
        setSaved(v);
        setStatus({ tone: "ok", text: s.saved });
        router.refresh();
      } else {
        setStatus({ tone: "error", text: errText(t.errors, r.error), field: r.field });
      }
    });
  }

  const fieldErr = (f: string) => (status?.tone === "error" && status.field === f ? status.text : null);

  return (
    <form onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]" noValidate>
      <div className="min-w-0 space-y-5">
        {/* details */}
        <section className={`${cardCls} space-y-5`}>
          <SectionTitle icon={ICONS.details} title={s.details} />
          <Field id="st-name" label={s.nameLabel} error={fieldErr("name")}>
            <input id="st-name" className={`${inputCls} py-3.5 font-semibold`} value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={60} required />
          </Field>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="st-bio" className="block text-[15px] font-semibold">
                {s.bioLabel}
              </label>
              <span className={`text-xs tabular-nums ${v.bio.length > BIO_MAX - 30 ? "font-semibold text-chili" : "text-muted"}`} aria-hidden>
                {v.bio.length}/{BIO_MAX}
              </span>
            </div>
            <textarea id="st-bio" className={`${inputCls} min-h-28 resize-y`} value={v.bio} onChange={(e) => set("bio", e.target.value)} maxLength={BIO_MAX} placeholder={s.bioPh} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="st-cat" label={s.categoryLabel}>
              <select id="st-cat" className={inputCls} value={v.category} onChange={(e) => set("category", e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.categories[c]}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="st-city" label={s.cityLabel} error={fieldErr("city")}>
              <CityPicker id="st-city" value={v.city} onChange={(k) => set("city", k)} lang={lang} placeholder={t.onboarding.cityPh} invalid={!!fieldErr("city")} />
            </Field>
          </div>
        </section>

        {/* link + WhatsApp */}
        <section className={`${cardCls} space-y-5`}>
          <SectionTitle icon={ICONS.link} title={s.linkSection} hint={s.linkHint} />
          <div className="space-y-1.5">
            <label htmlFor="st-slug" className="sr-only">
              {s.slugLabel}
            </label>
            <SlugField id="st-slug" value={v.slug} current={saved.slug} onChange={(x) => set("slug", x)} onState={setSlugState} t={t.onboarding} errors={t.errors} />
            {slugChanging && (
              <p className="flex gap-2 rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium" role="note">
                <span aria-hidden>⚠</span> {s.slugWarn}
              </p>
            )}
          </div>

          <div className="border-t border-line pt-5">
            <Field id="st-wa" label={s.whatsappLabel} hint={s.contactHint} error={fieldErr("whatsapp")}>
              <div className="flex items-stretch overflow-hidden rounded-2xl bg-white ring-1 ring-ink/12 focus-within:ring-2 focus-within:ring-turmeric has-[[aria-invalid=true]]:ring-2 has-[[aria-invalid=true]]:ring-chili/70">
                <span className="flex select-none items-center bg-wa/12 px-3.5 text-wa-dark" aria-hidden>
                  <WhatsAppIcon className="size-5" />
                </span>
                <input
                  id="st-wa"
                  className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[16px] text-ink outline-none placeholder:text-ink/35"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={v.whatsapp}
                  onChange={(e) => set("whatsapp", e.target.value)}
                  placeholder="077 123 4567"
                  aria-invalid={!!fieldErr("whatsapp")}
                />
              </div>
            </Field>
          </div>
        </section>

        {/* look */}
        <section className={`${cardCls} space-y-6`}>
          <SectionTitle icon={ICONS.look} title={s.look} />
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-[15px] font-semibold">{s.logoLabel}</p>
              <SingleImageUpload kind="logo" value={v.logoPublicId} initial={saved.logoPublicId} onChange={(id) => set("logoPublicId", id)} t={t.upload} label={s.logoLabel} />
              <p className="text-xs text-muted">{s.logoHint}</p>
            </div>
            <div className="min-w-0 space-y-2">
              <p className="text-[15px] font-semibold">{s.coverLabel}</p>
              <SingleImageUpload kind="cover" shape="wide" value={v.coverPublicId} initial={saved.coverPublicId} onChange={(id) => set("coverPublicId", id)} t={t.upload} label={s.coverLabel} />
              <p className="text-xs text-muted">{s.coverHint}</p>
            </div>
          </div>

          <fieldset className="border-t border-line pt-5">
            <legend className="sr-only">{s.accentLabel}</legend>
            <p className="text-[15px] font-semibold" aria-hidden>
              {s.accentLabel}
            </p>
            <p className="mt-0.5 text-xs text-muted">{s.accentHint}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              {ACCENTS.map((c) => (
                <label key={c} className="cursor-pointer">
                  <input type="radio" name="accent" value={c} checked={accentUp === c} onChange={() => set("accent", c)} className="peer sr-only" />
                  <span
                    className="grid size-10 place-items-center rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] ring-2 ring-transparent ring-offset-2 transition-transform hover:scale-105 peer-checked:ring-ink peer-focus-visible:ring-turmeric [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
                    style={{ background: c, color: readableOn(c) }}
                    aria-label={c}
                  >
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m5 12 4.5 4.5L19 7" />
                    </svg>
                  </span>
                </label>
              ))}
              <label
                className={`relative grid size-10 cursor-pointer place-items-center rounded-full bg-[conic-gradient(#E63946,#F5B700,#25D366,#3A86FF,#8338EC,#E63946)] ring-2 ring-offset-2 focus-within:ring-turmeric ${customAccent ? "ring-ink" : "ring-transparent"}`}
                title={s.custom}
              >
                <span className="size-5 rounded-full ring-2 ring-white" style={{ background: customAccent ? v.accent : "#fff" }} aria-hidden />
                <input type="color" aria-label={s.custom} value={v.accent} onChange={(e) => set("accent", e.target.value.toUpperCase())} className="absolute inset-0 size-full cursor-pointer opacity-0" />
              </label>
            </div>
          </fieldset>
        </section>

        {status && !["name", "whatsapp", "city"].includes(status.field ?? "") && <Alert tone={status.tone}>{status.text}</Alert>}

        <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 lg:bottom-4">
          <div className="flex items-center gap-3 rounded-full bg-white/90 p-1.5 pl-4 shadow-[0_18px_40px_-18px_rgb(15_23_42/0.55)] ring-1 ring-ink/5 backdrop-blur">
            <p className="flex min-w-0 flex-1 items-center gap-2 text-xs font-semibold leading-tight sm:text-sm" aria-live="polite">
              <span className={`size-2 shrink-0 rounded-full ${dirty ? "bg-turmeric" : "bg-wa"}`} aria-hidden />
              <span className={`line-clamp-2 ${dirty ? "text-ink" : "text-muted"}`}>{dirty ? s.unsaved : s.upToDate}</span>
            </p>
            <button type="submit" className={`${btnPrimary} shrink-0 px-6 sm:px-8`} disabled={pending || (slugChanging && slugState !== "ok")}>
              {pending ? (
                <>
                  <Spinner /> {s.saving}
                </>
              ) : (
                s.save
              )}
            </button>
          </div>
        </div>
      </div>

      <ShopPreview t={t} lang={lang} v={v} items={items} />
    </form>
  );
}

/** Wide screens: the shop header as customers will see it, updated as the seller edits. */
function ShopPreview({ t, lang, v, items }: { t: Dict["dash"]; lang: Lang; v: StallFormValues; items: PreviewItem[] }) {
  const s = t.settings;
  const name = v.name.trim() || t.onboarding.previewName;
  const vars = { "--accent": v.accent, "--on-accent": readableOn(v.accent) } as CSSProperties;
  const meta = [t.categories[v.category as keyof typeof t.categories], cityName(v.city, lang)].filter(Boolean).join(" · ");
  return (
    <aside className="sticky top-24 hidden lg:block" aria-label={s.preview}>
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
        <span className="size-2 rounded-full bg-wa" aria-hidden /> {s.preview}
      </p>
      <div className="rounded-[2.25rem] bg-ink p-2 shadow-[0_40px_70px_-30px_rgb(15_23_42/0.6)]" style={vars}>
        <div className="overflow-hidden rounded-[1.8rem] bg-bg">
          <div className="truncate bg-white px-4 py-2 text-center text-[11px] font-semibold text-muted">saappuwa.com/{v.slug || "…"}</div>
          <div className="relative aspect-[12/5] overflow-hidden bg-[var(--accent)]">
            {v.coverPublicId ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
              <img src={cldUrl(v.coverPublicId, { w: 600, h: 250 })} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <div className="size-full bg-[radial-gradient(ellipse_at_30%_20%,rgb(255_255_255/0.45),transparent_60%)]" />
            )}
          </div>
          <div className="relative -mt-8 px-4">
            <div className="size-16 overflow-hidden rounded-2xl bg-white shadow ring-4 ring-white">
              {v.logoPublicId ? (
                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
                <img src={cldUrl(v.logoPublicId, { w: 128, h: 128 })} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <div className="grid size-full place-items-center bg-[var(--accent)] text-2xl font-extrabold text-[var(--on-accent)]">{name.slice(0, 1).toUpperCase()}</div>
              )}
            </div>
            <p className="mt-2 truncate text-lg font-extrabold leading-tight">{name}</p>
            <p className="min-h-4 truncate text-xs text-muted">{meta}</p>
            {v.bio.trim() && <p className="mt-1.5 line-clamp-2 whitespace-pre-line text-xs leading-relaxed text-ink/75">{v.bio}</p>}
          </div>
          <div className="mx-3 mt-3 flex h-10 items-center justify-center gap-2 rounded-full bg-wa text-xs font-bold">
            <WhatsAppIcon className="size-4" /> {t.onboarding.orderButton}
          </div>
          <div className="grid grid-cols-2 gap-2 p-3">
            {(items.length ? items.slice(0, 4) : [null, null]).map((it, i) => (
              <div key={it?.id ?? i} className="overflow-hidden rounded-2xl bg-white">
                <div className="aspect-square bg-ink/5">
                  {it?.cover && (
                    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
                    <img src={cldUrl(it.cover, { w: 200, h: 200 })} alt="" loading="lazy" className="size-full object-cover" />
                  )}
                </div>
                <div className="px-2 py-1.5">
                  {it ? (
                    <>
                      <p className="truncate text-[11px] font-bold">{it.name}</p>
                      <p className="text-[11px] font-semibold text-ink/60">Rs. {it.price.toLocaleString("en-LK")}</p>
                    </>
                  ) : (
                    <span className="block h-2 w-3/4 rounded-full bg-ink/8" />
                  )}
                </div>
              </div>
            ))}
          </div>
          {!items.length && <p className="pb-3 text-center text-[11px] text-muted">{s.previewItems}</p>}
        </div>
      </div>
    </aside>
  );
}
