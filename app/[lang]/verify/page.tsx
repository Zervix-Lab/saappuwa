import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { VerifyForm } from "@/components/auth/VerifyForm";
import { AuthShell, authCard } from "@/components/auth/AuthShell";
import { requireSession, safeCallback } from "@/lib/auth-guards";
import { connectDB } from "@/lib/db";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { OTP_RESEND_SEC } from "@/lib/otp";
import { EmailOtp } from "@/models/EmailOtp";

export async function generateMetadata({ params }: PageProps<"/[lang]/verify">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).auth.otp.metaTitle, robots: { index: false, follow: false } };
}

/** Email/password accounts confirm their email here (code sent at sign-up). */
export default async function VerifyPage({ params, searchParams }: PageProps<"/[lang]/verify">) {
  const lang = asLocale((await params).lang);
  const t = getDict(lang).auth;
  const sp = await searchParams;
  const rawNext = sp.next;
  const mailFailed = sp.mail === "failed";
  const next = safeCallback(typeof rawNext === "string" ? rawNext : undefined, localePath(lang, "/dashboard/onboarding"));
  const self = `${localePath(lang, "/verify")}?next=${encodeURIComponent(next)}`;
  const actor = await requireSession(self);
  if (actor.verified) redirect(next);

  const email = (await auth())?.user?.email ?? "";
  await connectDB();
  const otp = await EmailOtp.findOne({ email, purpose: "verify" }, { lastSentAt: 1 }).lean();
  const resendIn = otp ? Math.max(0, Math.ceil((otp.lastSentAt.getTime() + OTP_RESEND_SEC * 1000 - Date.now()) / 1000)) : 0;

  async function doSignOut() {
    "use server";
    await signOut({ redirectTo: localePath(lang, "/register") });
  }

  return (
    <AuthShell lang={lang} t={t.flow} path={`/verify?next=${encodeURIComponent(next.replace(/^\/si(?=\/|$)/, ""))}`} step={0}>
      <div className={`${authCard} text-center`}>
        <span className="relative mx-auto grid size-16 place-items-center rounded-3xl bg-turmeric/25 text-ink shadow-[inset_0_1px_0_#fff]" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 6.5h17v11h-17zM3.5 7.5l8.5 6 8.5-6" />
          </svg>
          <span className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-wa text-ink ring-4 ring-white">
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12 4.5 4.5L19 7" />
            </svg>
          </span>
        </span>
        <h1 className="mt-4 text-[1.65rem] font-extrabold leading-tight tracking-[-0.03em]">{t.otp.title}</h1>
        <p className="mt-2 break-words text-[15px] leading-relaxed text-muted">
          {t.otp.sub.split("{email}")[0]}
          <strong className="inline-block max-w-full break-all rounded-full bg-bg px-3 py-0.5 align-middle text-[14px] text-ink">{email}</strong>
          {t.otp.sub.split("{email}")[1] ?? ""}
        </p>
        <div className="mt-6">
          <VerifyForm t={t.otp} lang={lang} next={next} resendIn={resendIn} mailFailed={mailFailed} />
        </div>
        <form action={doSignOut} className="-mx-6 -mb-6 mt-7 rounded-b-4xl bg-bg px-6 py-5 text-sm text-ink/80 sm:-mx-8 sm:-mb-8 sm:px-8">
          {t.otp.wrongEmail}{" "}
          <button type="submit" className="-my-2 inline-block py-2 font-bold text-ink underline underline-offset-4">
            {t.otp.signOut}
          </button>
        </form>
      </div>
    </AuthShell>
  );
}
