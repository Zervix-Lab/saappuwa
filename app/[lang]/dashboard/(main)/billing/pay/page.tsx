import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyButton } from "@/components/dash/CopyButton";
import { GoLiveSteps } from "@/components/dash/GoLiveSteps";
import { PaymentForm } from "@/components/dash/PaymentForm";
import { planLabel } from "@/components/dash/PlanCards";
import { Alert, cardCls } from "@/components/dash/ui";
import { ArrowLeft } from "@/components/ui/Icons";
import { sellerPage } from "@/lib/dash";
import { todayLk } from "@/lib/dates";
import { fill, getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getActivePlan, getBank, getBillingState } from "@/lib/services/billing";
import { displayUrl } from "@/lib/site";
import { PAYMENT_MAX_AGE_DAYS } from "@/lib/validation";
import { formatRs } from "@/lib/whatsapp";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/billing/pay">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.billing.title };
}

/** "1. Pay Rs. 990 …" → number badge + "Pay Rs. 990 …" (the strings keep their numbers for plain-text uses). */
function Step({ n, children, hint }: { n: number; children: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white" aria-hidden>
        {n}
      </span>
      <div className="min-w-0 pt-0.5">
        <h2 className="text-[17px] font-extrabold leading-snug tracking-[-0.02em]">{children.replace(/^\d+\.\s*/, "")}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
    </div>
  );
}

export default async function PayPage({ params, searchParams }: PageProps<"/[lang]/dashboard/billing/pay">) {
  const raw = (await searchParams).plan;
  const planId = typeof raw === "string" ? raw : "";
  const { lang, actor, t } = await sellerPage((await params).lang, `/dashboard/billing/pay?plan=${encodeURIComponent(planId)}`);
  const p = t.pay;
  const billing = localePath(lang, "/dashboard/billing");
  const [plan, bank, state] = await Promise.all([getActivePlan(planId), getBank(), getBillingState(actor)]);
  if (!plan) redirect(`${billing}?error=plan_invalid`);
  if (!state || state.pending || state.stall.status === "suspended") redirect(billing);

  const amount = formatRs(plan.priceLKR);
  const rows = bank
    ? ([
        [p.bankName, bank.bankName],
        [p.branch, bank.branch],
        [p.accountName, bank.accountName],
        [p.accountNumber, bank.accountNumber],
      ] as const)
    : [];

  return (
    <div className="space-y-4">
      <Link href={billing} className="-my-2 inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft /> {p.changePlan}
      </Link>

      <section className="rounded-3xl bg-ink p-5 text-white shadow-[0_28px_60px_-30px_rgb(11_13_18/0.85)] sm:p-6">
        <h1 className="text-[1.15rem] font-bold tracking-[-0.01em] text-white/80">{fill(p.title, { plan: planLabel(plan, t.billing) })}</h1>
        <p className="mt-2 text-sm font-semibold text-white/60">{p.amount}</p>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-3">
          <strong data-testid="pay-amount" className="text-[2.6rem] font-extrabold leading-none tracking-[-0.04em]">
            Rs. {amount}
          </strong>
          <span className="text-sm text-white/65">{fill(t.billing.forDays, { days: plan.durationDays })}</span>
        </p>
      </section>

      <section className={`${cardCls} !py-4`}>
        <GoLiveSteps steps={t.billing.steps} current={1} label={t.billing.title} />
      </section>

      {!bank ? (
        <Alert>{p.bankMissing}</Alert>
      ) : (
        <>
          <section className={`${cardCls} space-y-4`}>
            <Step n={1} hint={p.step1Hint}>
              {fill(p.step1, { amount })}
            </Step>
            <dl className="divide-y divide-line rounded-2xl bg-bg px-4" data-testid="bank">
              {rows.map(([k, v]) =>
                v ? (
                  <div key={k} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-muted">{k}</dt>
                      <dd className={`break-all font-bold ${k === p.accountNumber ? "text-xl tracking-wide tabular-nums" : ""}`}>{v}</dd>
                    </div>
                    {k === p.accountNumber && <CopyButton text={v.replace(/\s/g, "")} label={p.copy} done={p.copied} />}
                  </div>
                ) : null,
              )}
            </dl>
            <p className="flex gap-2 rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium">
              <span aria-hidden>✍️</span>
              <span className="min-w-0 break-words">{fill(p.remarkHint, { link: displayUrl(`/${state.stall.slug}`) })}</span>
            </p>
          </section>

          <section className={`${cardCls} space-y-5`}>
            <Step n={2}>{p.step2}</Step>
            <PaymentForm t={t} lang={lang} planId={plan.id} today={todayLk()} oldest={todayLk(new Date(Date.now() - PAYMENT_MAX_AGE_DAYS * 864e5))} />
          </section>
        </>
      )}
    </div>
  );
}
