"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { googleRegisterAction, registerAction } from "@/app/actions/auth";
import { GOOGLE_AUTH } from "@/lib/constants";
import { Alert, btnSecondary, Spinner } from "@/components/dash/ui";
import type { Dict } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { PasswordInput } from "./PasswordInput";


export function GoogleG() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.1 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z" />
    </svg>
  );
}

const ICON: Record<string, string> = {
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
};
export function FieldIcon({ name }: { name: keyof typeof ICON }) {
  return (
    <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 z-10 size-5 -translate-y-1/2 text-ink/35" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICON[name]} />
    </svg>
  );
}

export const iconInput =
  "block w-full rounded-2xl bg-white py-3.5 pl-12 pr-4 text-[16px] text-ink ring-1 ring-ink/12 placeholder:text-ink/35 outline-none transition-shadow focus:ring-2 focus:ring-turmeric aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-chili/70";

function Row({ id, label, icon, error, children }: { id: string; label: string; icon: keyof typeof ICON; error?: string | null; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <FieldIcon name={icon} />
        {children}
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-chili">
          {error}
        </p>
      )}
    </div>
  );
}

/** 0 too short · 1 weak · 2 good · 3 strong (length + variety; a nudge, not a rule). */
export function strength(pw: string) {
  if (pw.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((r) => r.test(pw)).length;
  return pw.length >= 12 && kinds >= 3 ? 3 : kinds >= 2 || pw.length >= 12 ? 2 : 1;
}
export function StrengthMeter({ pw, labels }: { pw: string; labels: readonly string[] }) {
  if (!pw) return null;
  const s = strength(pw);
  const tone = ["bg-chili", "bg-turmeric", "bg-wa", "bg-wa-dark"][s];
  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.max(1, s) ? tone : "bg-ink/10"}`} />
        ))}
      </div>
      <span className="w-20 text-right text-xs font-semibold text-muted">{labels[s]}</span>
    </div>
  );
}

/**
 * Sign-up step 1: name, email, mobile, password, or Google. The package is chosen
 * later, at the go-live step (a `planId` from the landing page is only a preselection).
 * Server actions validate everything again; success → email code page.
 */
export function RegisterForm({ t, lang, slug, planId }: { t: Dict["auth"]; lang: Locale; slug?: string; planId?: string }) {
  const r = t.reg;
  const f = t.flow;
  const [v, setV] = useState({ name: "", email: "", mobile: "", password: "", planId: planId ?? "" });
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [pending, start] = useTransition();
  const [googling, startGoogle] = useTransition();
  const set = (k: keyof typeof v, val: string) => {
    setError(null);
    setV((c) => ({ ...c, [k]: val }));
  };
  const msg = (code: string) => (r.errors as Record<string, string>)[code] ?? r.errors.generic;

  function submit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await registerAction(lang, v, slug);
      if (res && !res.ok) setError({ text: msg(res.error), field: res.field });
    });
  }
  const err = (k: string) => (error?.field === k ? error.text : null);
  const busy = pending || googling;

  return (
    <div className="space-y-5 text-left">
      {/* Google sign-up is on hold (GOOGLE_AUTH) */}
      {GOOGLE_AUTH && (
      <>
      <button type="button" className={`${btnSecondary} h-13 w-full text-[16px] shadow-[0_10px_24px_-16px_rgb(15_23_42/0.5)]`} disabled={busy} onClick={() => startGoogle(async () => googleRegisterAction(lang, v.planId, slug))}>
        {googling ? <Spinner /> : <GoogleG />} {r.google}
      </button>

      <div className="flex items-center gap-3 text-xs font-semibold text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        {r.orEmail}
        <span className="h-px flex-1 bg-line" />
      </div>
      </>
      )}

      <form onSubmit={submit} className="space-y-5" noValidate data-testid="register-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <Row id="reg-name" label={r.name} icon="user" error={err("name")}>
            <input id="reg-name" className={iconInput} value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={60} autoComplete="name" placeholder={r.namePh} aria-invalid={!!err("name") || undefined} required />
          </Row>
          <Row id="reg-mobile" label={r.mobile} icon="phone" error={err("mobile")}>
            <input id="reg-mobile" type="tel" className={iconInput} value={v.mobile} onChange={(e) => set("mobile", e.target.value)} maxLength={20} autoComplete="tel" inputMode="tel" placeholder={r.mobilePh} aria-invalid={!!err("mobile") || undefined} required />
          </Row>
        </div>
        <p className="-mt-2 text-sm text-muted">{r.mobileHint}</p>
        <Row id="reg-email" label={t.email} icon="mail" error={err("email")}>
          <input id="reg-email" type="email" className={iconInput} value={v.email} onChange={(e) => set("email", e.target.value)} maxLength={254} autoComplete="email" inputMode="email" placeholder="you@example.com" aria-invalid={!!err("email") || undefined} required />
        </Row>
        <div className="space-y-1.5">
          <label htmlFor="reg-password" className="block text-sm font-semibold">
            {t.password}
          </label>
          <div className="relative">
            <FieldIcon name="lock" />
            <PasswordInput id="reg-password" value={v.password} onChange={(x) => set("password", x)} autoComplete="new-password" show={t.show} hide={t.hide} invalid={!!err("password")} describedBy="reg-password-hint" withIcon />
          </div>
          <StrengthMeter pw={v.password} labels={f.strength} />
          <p id="reg-password-hint" className={`text-sm ${err("password") ? "font-medium text-chili" : "text-muted"}`}>
            {err("password") ?? r.passwordHint}
          </p>
        </div>

        {error && !["name", "email", "mobile", "password"].includes(error.field ?? "") && <Alert>{error.text}</Alert>}

        <button
          type="submit"
          disabled={busy}
          className="group press inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink text-[16px] font-bold text-white shadow-[0_14px_30px_-14px_rgb(11_13_18/0.8)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-ink-2 active:translate-y-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
        >
          {pending ? (
            <>
              <Spinner /> {r.creating}
            </>
          ) : (
            <>
              {r.create}
              <svg viewBox="0 0 24 24" className="size-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </>
          )}
        </button>
      </form>

      <ul className="flex flex-wrap justify-center gap-2">
        {f.trust.map((x) => (
          <li key={x} className="flex items-center gap-1.5 rounded-full bg-bg px-3 py-1.5 text-xs font-semibold text-ink/75">
            <span className="grid size-4 place-items-center rounded-full bg-wa/20 text-wa-dark" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12 4.5 4.5L19 7" />
              </svg>
            </span>
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}
