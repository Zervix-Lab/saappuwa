"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { resendVerifyCodeAction, verifyEmailAction } from "@/app/actions/otp";
import { Alert, Spinner } from "@/components/dash/ui";
import type { Dict } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/fill";
import { OTP_RESEND_SEC } from "@/lib/otp-config";
import { CodeInput } from "./CodeInput";

/** Enter the emailed code; resend after a countdown. Success redirects (server action). */
export function VerifyForm({ t, lang, next, resendIn, mailFailed = false }: { t: Dict["auth"]["otp"]; lang: Locale; next: string; resendIn: number; mailFailed?: boolean }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(mailFailed ? { tone: "error", text: t.errors.send_failed } : null);
  const [wait, setWait] = useState(resendIn);
  const [pending, start] = useTransition();
  const [sending, startSend] = useTransition();
  const err = (c: string) => (t.errors as Record<string, string>)[c] ?? t.errors.generic;

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  function submit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    start(async () => {
      const r = await verifyEmailAction(lang, code, next);
      if (r && !r.ok) setMsg({ tone: "error", text: err(r.error) });
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 text-left" noValidate data-testid="verify-form">
      <div className="space-y-2">
        <label htmlFor="otp-code" className="block text-sm font-semibold">
          {t.code}
        </label>
        <CodeInput id="otp-code" value={code} onChange={setCode} label={t.code} invalid={msg?.tone === "error"} />
      </div>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <button
        type="submit"
        disabled={pending || code.length !== 6}
        className="group press inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink text-[16px] font-bold text-white shadow-[0_14px_30px_-14px_rgb(11_13_18/0.8)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-ink-2 active:translate-y-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
      >
        {pending ? (
          <>
            <Spinner /> {t.verifying}
          </>
        ) : (
          <>
            {t.verify}
            <svg viewBox="0 0 24 24" className="size-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </>
        )}
      </button>

      <p className="flex items-start gap-2.5 rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium leading-snug">
        <span className="mt-0.5 shrink-0" aria-hidden>
          📬
        </span>
        {t.noEmail}
      </p>

      {/* resend: a pill that fills up while the cooldown runs */}
      <button
        type="button"
        className="press relative mx-auto flex h-11 w-full max-w-xs items-center justify-center overflow-hidden rounded-full bg-white px-5 text-sm font-semibold ring-1 ring-ink/12 transition-transform hover:-translate-y-0.5 disabled:pointer-events-none disabled:text-ink/55"
        disabled={wait > 0 || sending}
        onClick={() =>
          startSend(async () => {
            const r = await resendVerifyCodeAction(lang);
            if (r.ok) {
              setMsg({ tone: "ok", text: t.sent });
              setWait(r.retryIn ?? OTP_RESEND_SEC);
              setCode("");
            } else {
              setMsg({ tone: "error", text: err(r.error) });
              if (r.retryIn) setWait(r.retryIn);
            }
          })
        }
      >
        {wait > 0 && <span aria-hidden className="absolute inset-y-0 left-0 bg-bg transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(100, (wait / OTP_RESEND_SEC) * 100)}%` }} />}
        <span className="relative">{wait > 0 ? fill(t.resendIn, { s: wait }) : t.resend}</span>
      </button>
    </form>
  );
}
