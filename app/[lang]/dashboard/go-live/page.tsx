import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoLiveSteps } from "@/components/dash/GoLiveSteps";
import { GoLiveWizard } from "@/components/dash/GoLiveWizard";
import { planLabel } from "@/components/dash/PlanCards";
import { btnPrimary, btnSecondary, cardCls } from "@/components/dash/ui";
import { requireUser } from "@/lib/auth-guards";
import { GO_LIVE_HOURS } from "@/lib/constants";
import { getOwnStall } from "@/lib/dash";
import { todayLk } from "@/lib/dates";
import { fill, getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getBank, getBillingState, listPlans } from "@/lib/services/billing";
import { displayUrl } from "@/lib/site";
import { PAYMENT_MAX_AGE_DAYS } from "@/lib/validation";
import { formatRs } from "@/lib/whatsapp";
import { User } from "@/models/User";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/go-live">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.goLive.metaTitle };
}

/**
 * Sign-up step 3 + 4. Step 3: choose a package, pay, upload the slip and your name.
 * Step 4: the slip is in and the shop waits for an admin to approve it.
 * Live shops go back to the dashboard (renewals use Billing).
 */
export default async function GoLivePage({ params }: PageProps<"/[lang]/dashboard/go-live">) {
  const lang = asLocale((await params).lang);
  const dash = localePath(lang, "/dashboard");
  const actor = await requireUser(localePath(lang, "/dashboard/go-live"));
  const stall = await getOwnStall(actor.id);
  if (!stall) redirect(actor.role === "admin" ? "/admin" : localePath(lang, "/dashboard/onboarding"));
  if (stall.status === "active" || stall.status === "suspended") redirect(dash);

  const d = getDict(lang);
  const t = d.dash;
  const g = t.goLive;
  const state = await getBillingState(actor);
  const pending = state?.pending ?? null;
  const waiting = stall.status === "payment_submitted" || !!pending;

  if (waiting) {
    return (
      <AuthShell lang={lang} t={d.auth.flow} path="/dashboard/go-live" step={3}>
        <div className="space-y-4" data-testid="golive-waiting">
          <section className="rounded-4xl bg-ink p-6 text-center text-white shadow-[0_30px_70px_-34px_rgb(11_13_18/0.85)] sm:p-8">
            <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-turmeric text-ink" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
              </svg>
            </span>
            <h1 className="mt-4 text-[1.65rem] font-extrabold leading-tight tracking-[-0.03em]">{g.waitTitle}</h1>
            {pending && (
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-white/75">
                {fill(g.waitBody, { plan: planLabel({ name: pending.planName }, t.billing), amount: formatRs(pending.amountLKR), hours: GO_LIVE_HOURS })}
              </p>
            )}
            <p className="mt-3 inline-flex rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-white/85">saappuwa.com/{stall.slug}</p>
          </section>

          <section className={`${cardCls} !py-5`}>
            <GoLiveSteps steps={g.track} current={1} label={g.waitTitle} />
          </section>

          <section className={`${cardCls} space-y-3`}>
            <h2 className="text-lg font-extrabold tracking-[-0.02em]">{g.meanwhile}</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <Link href={localePath(lang, "/dashboard/items/new")} className={`${btnPrimary} h-12`}>
                {g.addItems}
              </Link>
              <Link href={localePath(lang, "/dashboard/preview")} className={`${btnSecondary} h-12`}>
                {g.preview}
              </Link>
            </div>
            <Link href={dash} className="block py-2 text-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
              {g.dashboard}
            </Link>
          </section>
        </div>
      </AuthShell>
    );
  }

  const [plans, bank, me] = await Promise.all([listPlans(), getBank(), User.findById(actor.id, { preferredPlanId: 1 }).lean()]);
  return (
    <AuthShell lang={lang} t={d.auth.flow} path="/dashboard/go-live" step={2}>
      <GoLiveWizard
        t={t}
        lang={lang}
        plans={plans}
        bank={bank}
        preferredId={me?.preferredPlanId ? String(me.preferredPlanId) : null}
        remark={displayUrl(`/${stall.slug}`)}
        today={todayLk()}
        oldest={todayLk(new Date(Date.now() - PAYMENT_MAX_AGE_DAYS * 864e5))}
        rejected={state?.rejected ? { reason: state.rejected.rejectReason } : null}
      />
      <div className="mt-5 text-center">
        <Link href={dash} data-testid="golive-later" className="inline-block py-2 text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
          {g.later}
        </Link>
        <p className="mt-1 text-xs text-muted">{g.laterHint}</p>
      </div>
    </AuthShell>
  );
}
