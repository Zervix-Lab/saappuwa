"use client";

import { useState, useTransition, type FormEvent } from "react";
import { loginAction } from "@/app/actions/auth";
import { Alert, Spinner } from "@/components/dash/ui";
import type { Dict } from "@/lib/i18n";
import { localePath, type Locale } from "@/lib/i18n/config";
import { PasswordInput } from "./PasswordInput";
import { FieldIcon, iconInput } from "./RegisterForm";

/** Email + password sign-in. On success the server action redirects (to the callback page). */
export function LoginForm({ t, lang, callbackUrl }: { t: Dict["auth"]; lang: Locale; callbackUrl?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await loginAction(lang, { email, password }, callbackUrl);
      if (r && !r.ok) setError(r.error === "rate_limited" ? t.rateLimited : t.invalidCredentials);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 text-left" noValidate data-testid="login-form">
      <div className="space-y-1.5">
        <label htmlFor="login-email" className="block text-sm font-semibold">
          {t.email}
        </label>
        <div className="relative">
          <FieldIcon name="mail" />
          <input id="login-email" type="email" className={iconInput} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" maxLength={254} placeholder="you@example.com" required />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="login-password" className="block text-sm font-semibold">
            {t.password}
          </label>
          <a href={`${localePath(lang, "/forgot")}${email ? `?email=${encodeURIComponent(email)}` : ""}`} className="-my-2 inline-block py-2 text-sm font-semibold text-ink/70 underline underline-offset-4 hover:text-ink">
            {t.forgotLink}
          </a>
        </div>
        <div className="relative">
          <FieldIcon name="lock" />
          <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" show={t.show} hide={t.hide} invalid={!!error} withIcon />
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      <button
        type="submit"
        disabled={pending || !email || !password}
        className="group press inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink text-[16px] font-bold text-white shadow-[0_14px_30px_-14px_rgb(11_13_18/0.8)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-ink-2 active:translate-y-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
      >
        {pending ? (
          <>
            <Spinner /> {t.signingIn}
          </>
        ) : (
          <>
            {t.signIn}
            <svg viewBox="0 0 24 24" className="size-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </>
        )}
      </button>
    </form>
  );
}
