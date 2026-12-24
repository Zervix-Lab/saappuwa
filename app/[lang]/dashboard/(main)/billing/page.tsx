import type { Metadata } from "next";
import { GoLiveSteps } from "@/components/dash/GoLiveSteps";
import { PlanCards, planLabel } from "@/components/dash/PlanCards";
import { errText } from "@/components/dash/errors";
import { Alert, cardCls, PageHeader, StatusBadge } from "@/components/dash/ui";
import { sellerPage } from "@/lib/dash";
import { daysUntil, formatDate } from "@/lib/dates";
import { fill, getDict } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getBillingState, listPlans } from "@/lib/services/billing";
import { formatRs } from "@/lib/whatsapp";
import { User } from "@/models/User";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/billing">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.billing.title };
}

const PAY_TONE = { pending: "bg-turmeric/20 text-ink", approved: "bg-wa/15 text-wa-dark", rejected: "bg-chili/10 text-chili" } as const;
const PAY_ICON = {
  pending: { box: "bg-turmeric/20 text-ink", path: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" },
  approved: { box: "bg-wa/15 text-wa-dark", path: "m5 12 4.5 4.5L19 7" },
  rejected: { box: "bg-chili/10 text-chili", path: "M6 6l12 12M18 6 6 18" },
} as const;

export default async function BillingPage({ params, searchParams }: PageProps<"/[lang]/dashboard/billing">) {
  const { lang, actor, t } = await sellerPage((await params).lang, "/dashboard/billing");
  const b = t.billing;
  const sp = await searchParams;
  const [state, plans, me] = await Promise.all([getBillingState(actor), listPlans(), User.findById(actor.id, { preferredPlanId: 1 }).lean()]);
  if (!state) return null; // sellerPage already sent shop-less users to onboarding
  const { stall, plan, payments, pending, rejected } = state;
  const exp = stall.expiresAt ? new Date(stall.expiresAt) : null;
  const left = exp ? daysUntil(exp) : null;
  const suspended = stall.status === "suspended";
  const hadPlan = !!plan || stall.status === "active" || stall.status === "expired";
  const total = plan?.durationDays ?? 30;
  const pct = left !== null && left > 0 ? Math.min(100, Math.round((left / total) * 100)) : 0;
  const stepNow = stall.status === "payment_submitted" ? 2 : stall.status === "draft" || stall.status === "pending_payment" ? 0 : -1;

  return (
    <div className="space-y-4">
      <PageHeader title={b.title} sub={t.subs.billing} />

      {sp.submitted === "1" && <Alert tone="ok">{b.submitted}</Alert>}
      {typeof sp.error === "string" && <Alert>{errText(t.errors, sp.error)}</Alert>}

      {/* where things stand */}
      <section className="rounded-3xl bg-ink p-5 text-white shadow-[0_28px_60px_-30px_rgb(11_13_18/0.85)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-white/65">{b.status}</p>
            <div className="mt-1.5" data-testid="billing-status">
              <span className="inline-flex rounded-full bg-white p-0.5">
                <StatusBadge status={stall.status} label={t.status[stall.status]} />
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-white/65">{b.plan}</p>
            <p className="mt-1 text-xl font-extrabold tracking-[-0.02em]">{plan ? planLabel(plan, b) : b.noPlan}</p>
            {plan && (
              <p className="text-sm text-white/65">
                Rs. {formatRs(plan.priceLKR)} · {fill(b.forDays, { days: plan.durationDays })}
              </p>
            )}
          </div>
        </div>
        {exp && (
          <div className="mt-5 border-t border-white/10 pt-4" data-testid="billing-expiry">
            {left !== null && left > 0 ? (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-semibold">{fill(b.liveUntil, { date: formatDate(exp, lang) })}</p>
                  <p className={`text-sm font-semibold ${left <= 5 ? "text-turmeric" : "text-white/70"}`}>{fill(b.daysLeft, { days: left })}</p>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15" aria-hidden>
                  <div className={`h-full rounded-full ${left <= 5 ? "bg-turmeric" : "bg-wa"}`} style={{ width: `${pct}%` }} />
                </div>
              </>
            ) : (
              <p className="font-semibold text-turmeric">{fill(b.expiredOn, { date: formatDate(exp, lang) })}</p>
            )}
          </div>
        )}
      </section>

      {stepNow >= 0 && !suspended && (
        <section className={`${cardCls} !py-4`}>
          <GoLiveSteps steps={b.steps} current={stepNow} label={b.title} />
        </section>
      )}

      {suspended && (
        <section className={`${cardCls} ring-chili/30`} role="alert">
          <h2 className="font-bold text-chili">{b.suspendedTitle}</h2>
          <p className="mt-1 text-sm text-muted">{b.suspendedBody}</p>
        </section>
      )}

      {pending && (
        <section data-testid="pending-card" className={`${cardCls} flex gap-3 !bg-turmeric/10`}>
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-turmeric/30" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={PAY_ICON.pending.path} />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="font-bold">{b.pendingTitle}</h2>
            <p className="mt-1 text-sm text-ink/80">{fill(b.pendingBody, { amount: formatRs(pending.amountLKR), plan: planLabel({ name: pending.planName, durationDays: pending.planDays }, b) })}</p>
          </div>
        </section>
      )}

      {rejected && !pending && (
        <section data-testid="rejected-card" className={`${cardCls} flex gap-3 !bg-chili/5`} role="alert">
          <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${PAY_ICON.rejected.box}`} aria-hidden>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d={PAY_ICON.rejected.path} />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="font-bold text-chili">{b.rejectedTitle}</h2>
            {rejected.rejectReason && <p className="mt-1 text-sm font-semibold">{fill(b.rejectedReason, { reason: rejected.rejectReason })}</p>}
            <p className="mt-1 text-sm text-muted">{b.rejectedBody}</p>
          </div>
        </section>
      )}

      {!suspended && !pending && plans.length > 0 && (
        <section aria-labelledby="plans-h" className="space-y-3 pt-1">
          <div>
            <h2 id="plans-h" className="text-lg font-extrabold tracking-[-0.02em]">
              {hadPlan ? b.renewTitle : b.choosePlan}
            </h2>
            {hadPlan && <p className="text-sm text-muted">{b.renewHint}</p>}
          </div>
          <PlanCards plans={plans} t={b} lang={lang} preferredId={me?.preferredPlanId ? String(me.preferredPlanId) : null} />
        </section>
      )}

      <section aria-labelledby="hist-h" className={cardCls}>
        <h2 id="hist-h" className="text-lg font-extrabold tracking-[-0.02em]">
          {b.history}
        </h2>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{b.noPayments}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line" data-testid="history">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3.5">
                <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${PAY_ICON[p.status].box}`} aria-hidden>
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={PAY_ICON[p.status].path} />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    Rs. {formatRs(p.amountLKR)} <span className="font-semibold text-ink/60">· {planLabel({ name: p.planName, durationDays: p.planDays }, b)}</span>
                  </p>
                  <p className="text-xs leading-snug text-muted">
                    {formatDate(p.createdAt, lang)}
                    {p.method ? ` · ${t.pay.methods[p.method]}` : ""}
                    {p.reference ? ` · ${p.reference}` : ""}
                  </p>
                  {p.status === "rejected" && p.rejectReason && <p className="mt-0.5 text-xs font-medium text-chili">{fill(b.rejectedReason, { reason: p.rejectReason })}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${PAY_TONE[p.status]}`}>{b.payStatus[p.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
