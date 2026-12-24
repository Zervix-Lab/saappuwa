"use client";

import { GOOGLE_AUTH } from "@/lib/constants";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { requestResetAction, resetPasswordAction } from "@/app/actions/otp";
import { Alert, Spinner } from "@/components/dash/ui";
import type { Dict } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/fill";
import { CodeInput } from "./CodeInput";
import { PasswordInput } from "./PasswordInput";
import { FieldIcon, iconInput, StrengthMeter } from "./RegisterForm";

const primary =
  "group press inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink text-[16px] font-bold text-white shadow-[0_14px_30px_-14px_rgb(11_13_18/0.8)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-ink-2 active:translate-y-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60";

const Arrow = () => (
  <svg viewBox="0 0 24 24" className="size-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** Two small dots-and-labels: 1 email → 2 code + new password. */
function Progress({ labels, step }: { labels: readonly string[]; step: 0 | 1 }) {
  return (
    <ol className="mb-6 flex items-center gap-2" data-testid="forgot-progress">
      {labels.map((label, i) => {
        const done = i < step;
        const now = i === step;
        return (
          <li key={label} aria-current={now ? "step" : undefined} className={`flex items-center gap-2 ${i === 0 ? "min-w-0" : "min-w-0 flex-1"}`}>
            {i > 0 && <span className={`h-0.5 min-w-4 flex-1 rounded-full ${done || now ? "bg-wa-dark" : "bg-ink/10"}`} aria-hidden />}
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                done ? "bg-wa-dark text-white" : now ? "bg-ink text-white ring-4 ring-turmeric/50" : "bg-white text-ink/40 ring-1 ring-ink/10"
              }`}
              aria-hidden
            >
              {done ? (
                <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12 4.5 4.5L19 7" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <span className={`truncate text-xs font-semibold ${now ? "text-ink" : "text-muted"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Step 1: email → code sent. Step 2: code + new password → signed in (server action redirects). */
export function ForgotForm({ t, auth, lang, initialEmail }: { t: Dict["auth"]["forgot"]; auth: Dict["auth"]; lang: Locale; initialEmail?: string }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState(initialEmail ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [pending, start] = useTransition();
  const msg = (c: string) => (t.errors as Record<string, string>)[c] ?? t.errors.generic;

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const send = () =>
    start(async () => {
      setError(null);
      const r = await requestResetAction(lang, email);
      if (r.ok) {
        setStep("code");
        setWait(r.retryIn ?? 60);
      } else setError(msg(r.error));
    });

  function submitEmail(e: FormEvent) {
    e.preventDefault();
    send();
  }
  function submitReset(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      setError(null);
      const r = await resetPasswordAction(lang, email, code, password);
      if (r && !r.ok) setError(msg(r.error));
    });
  }

  if (step === "email")
    return (
      <div>
        <Progress labels={t.steps} step={0} />
        <form onSubmit={submitEmail} className="space-y-5 text-left" noValidate data-testid="forgot-email">
          <div className="space-y-1.5">
            <label htmlFor="fp-email" className="block text-sm font-semibold">
              {auth.email}
            </label>
            <div className="relative">
              <FieldIcon name="mail" />
              <input id="fp-email" type="email" className={iconInput} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" maxLength={254} placeholder="you@example.com" required />
            </div>
          </div>
          {error && <Alert>{error}</Alert>}
          <button type="submit" className={primary} disabled={pending || !email}>
            {pending ? (
              <>
                <Spinner /> {t.sending}
              </>
            ) : (
              <>
                {t.send}
                <Arrow />
              </>
            )}
          </button>
          {GOOGLE_AUTH && (
          <p className="flex items-start gap-2.5 rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium leading-snug">
            <span className="mt-0.5 shrink-0" aria-hidden>
              💡
            </span>
            {t.googleNote}
          </p>
          )}
        </form>
      </div>
    );

  return (
    <div>
      <Progress labels={t.steps} step={1} />
      <form onSubmit={submitReset} className="space-y-5 text-left" noValidate data-testid="forgot-reset">
        <p className="flex items-start gap-3 rounded-2xl bg-wa/10 px-4 py-3.5 text-sm font-medium leading-snug text-wa-dark" role="status">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-wa/20" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 6.5h17v11h-17zM3.5 7.5l8.5 6 8.5-6" />
            </svg>
          </span>
          <span className="min-w-0 pt-0.5">{fill(t.sent, { email: email.trim().toLowerCase() })}</span>
        </p>
        <div className="space-y-2">
          <label htmlFor="fp-code" className="block text-sm font-semibold">
            {auth.otp.code}
          </label>
          <CodeInput id="fp-code" value={code} onChange={setCode} label={auth.otp.code} invalid={!!error} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="fp-password" className="block text-sm font-semibold">
            {t.newPassword}
          </label>
          <div className="relative">
            <FieldIcon name="lock" />
            <PasswordInput id="fp-password" value={password} onChange={setPassword} autoComplete="new-password" show={auth.show} hide={auth.hide} describedBy="fp-password-hint" withIcon />
          </div>
          <StrengthMeter pw={password} labels={auth.flow.strength} />
          <p id="fp-password-hint" className="text-sm text-muted">
            {auth.reg.passwordHint}
          </p>
        </div>
        {error && <Alert>{error}</Alert>}
        <button type="submit" className={primary} disabled={pending || code.length !== 6 || password.length < 8}>
          {pending ? (
            <>
              <Spinner /> {t.resetting}
            </>
          ) : (
            <>
              {t.reset}
              <Arrow />
            </>
          )}
        </button>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <button type="button" className="font-semibold underline underline-offset-4 disabled:no-underline disabled:opacity-50" disabled={wait > 0 || pending} onClick={send}>
            {wait > 0 ? fill(auth.otp.resendIn, { s: wait }) : auth.otp.resend}
          </button>
          <button
            type="button"
            className="font-semibold text-muted underline underline-offset-4"
            onClick={() => {
              setStep("email");
              setCode("");
              setError(null);
            }}
          >
            {t.changeEmail}
          </button>
        </div>
      </form>
    </div>
  );
}
