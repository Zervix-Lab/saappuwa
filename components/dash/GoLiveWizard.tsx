"use client";

import { useState, type ReactNode } from "react";
import type { Dict } from "@/lib/i18n";
import { localePath, type Locale } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/fill";
import type { PublicPlan } from "@/lib/services/billing";
import { formatRs } from "@/lib/whatsapp";
import { CopyButton } from "./CopyButton";
import { PaymentForm } from "./PaymentForm";
import { Alert, cardCls } from "./ui";

type T = Dict["dash"];

type Bank = { bankName: string; branch: string; accountName: string; accountNumber: string };

function StepHead({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white" aria-hidden>
        {n}
      </span>
      <div className="min-w-0 pt-0.5">
        <h2 className="text-[17px] font-extrabold leading-snug tracking-[-0.02em]">{title.replace(/^\d+\.\s*/, "")}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
    </div>
  );
}

/**
 * Step 3 of sign-up, all on one page: choose a package → see the bank account
 * and the exact amount → upload the slip + your name. Submitting hands the
 * shop to the admins (status `payment_submitted`); the page then switches to
 * the "waiting for approval" view.
 */
export function GoLiveWizard({
  t,
  lang,
  plans,
  bank,
  preferredId,
  remark,
  today,
  oldest,
  rejected,
}: {
  t: T;
  lang: Locale;
  plans: PublicPlan[];
  bank: Bank | null;
  preferredId: string | null;
  remark: string;
  today: string;
  oldest: string;
  rejected: { reason: string | null } | null;
}) {
  const g = t.goLive;
  const p = t.pay;
  const b = t.billing;
  const popularId = plans.length === 3 ? plans[1].id : null;
  const [planId, setPlanId] = useState(preferredId && plans.some((x) => x.id === preferredId) ? preferredId : (popularId ?? plans[0]?.id ?? ""));
  const plan = plans.find((x) => x.id === planId);
  const name = (x: PublicPlan) => (b.planNames as Record<string, string>)[x.name] ?? x.name;

  if (plans.length === 0) return <Alert>{g.noPlans}</Alert>;

  const amount = plan ? formatRs(plan.priceLKR) : "";
  const rows: [string, string][] = bank
    ? [
        [p.bankName, bank.bankName],
        [p.branch, bank.branch],
        [p.accountName, bank.accountName],
        [p.accountNumber, bank.accountNumber],
      ]
    : [];

  return (
    <div className="space-y-4" data-testid="golive-wizard">
      {rejected && (
        <section data-testid="rejected-card" className={`${cardCls} !bg-chili/5`} role="alert">
          <h2 className="font-bold text-chili">{b.rejectedTitle}</h2>
          {rejected.reason && <p className="mt-1 text-sm font-semibold">{fill(b.rejectedReason, { reason: rejected.reason })}</p>}
          <p className="mt-1 text-sm text-muted">{b.rejectedBody}</p>
        </section>
      )}

      {/* 1 · package */}
      <section className={`${cardCls} space-y-4`}>
        <StepHead n={1} title={g.chooseTitle} hint={g.chooseSub} />
        <div className="space-y-2.5" role="radiogroup" aria-label={g.chooseTitle}>
          {plans.map((x) => {
            const on = x.id === planId;
            return (
              <label key={x.id} className="block cursor-pointer">
                <input type="radio" name="plan" value={x.id} checked={on} onChange={() => setPlanId(x.id)} className="peer sr-only" data-testid={`golive-plan-${x.priceLKR}`} />
                <span
                  className={`relative flex items-center gap-4 rounded-3xl p-4 ring-1 transition-shadow peer-focus-visible:ring-4 peer-focus-visible:ring-turmeric/60 ${
                    on ? "bg-turmeric/10 ring-2 ring-ink" : "bg-white ring-ink/10 hover:ring-ink/25"
                  }`}
                >
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full ${on ? "bg-ink" : "ring-2 ring-ink/20"}`} aria-hidden>
                    {on && (
                      <svg viewBox="0 0 24 24" className="size-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="3.4">
                        <path d="m5 12 4.5 4.5L19 7" />
                      </svg>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-bold">{name(x)}</span>
                      {x.id === popularId && <span className="whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">{b.popular}</span>}
                      {x.id === preferredId && <span className="whitespace-nowrap rounded-full bg-turmeric px-2 py-0.5 text-xs font-bold text-ink">{b.yourChoice}</span>}
                    </span>
                    <span className="block text-sm text-muted">
                      {fill(b.upToItems, { n: x.maxItems })} · {fill(b.forDays, { days: x.durationDays })}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-xl font-extrabold tracking-[-0.02em]">Rs. {formatRs(x.priceLKR)}</span>
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-sm text-muted">{b.perks}</p>
      </section>

      {!bank ? (
        <Alert>{p.bankMissing}</Alert>
      ) : (
        plan && (
          <>
            {/* 2 · pay */}
            <section className={`${cardCls} space-y-4`}>
              <StepHead n={2} title={fill(p.step1, { amount })} hint={p.step1Hint} />
              <p className="rounded-2xl bg-ink px-4 py-3 text-white">
                <span className="block text-xs font-semibold text-white/60">{p.amount}</span>
                <strong data-testid="pay-amount" className="text-3xl font-extrabold tracking-[-0.03em]">
                  Rs. {amount}
                </strong>
              </p>
              <dl className="divide-y divide-line rounded-2xl bg-bg px-4" data-testid="bank">
                {rows.map(([k, v]) =>
                  v ? (
                    <div key={k} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-muted">{k}</dt>
                        <dd className={`break-all font-bold ${k === p.accountNumber ? "text-xl tabular-nums tracking-wide" : ""}`}>{v}</dd>
                      </div>
                      {k === p.accountNumber && <CopyButton text={v.replace(/\s/g, "")} label={p.copy} done={p.copied} />}
                    </div>
                  ) : null,
                )}
              </dl>
              <Note>{fill(p.remarkHint, { link: remark })}</Note>
            </section>

            {/* 3 · slip + name */}
            <section className={`${cardCls} space-y-5`}>
              <StepHead n={3} title={p.step2} />
              <PaymentForm t={t} lang={lang} planId={plan.id} today={today} oldest={oldest} after={localePath(lang, "/dashboard/go-live")} />
            </section>
          </>
        )
      )}
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2 rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium">
      <span aria-hidden>✍️</span>
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}
