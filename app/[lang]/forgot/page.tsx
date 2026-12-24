import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell, authCard } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/ForgotForm";
import { ArrowLeft } from "@/components/ui/Icons";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/forgot">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).auth.forgot.metaTitle, robots: { index: false, follow: false } };
}

/** Forgot password: email code → new password → signed in. */
export default async function ForgotPage({ params, searchParams }: PageProps<"/[lang]/forgot">) {
  const lang = asLocale((await params).lang);
  const t = getDict(lang).auth;
  const raw = (await searchParams).email;
  const email = typeof raw === "string" ? raw.slice(0, 254) : undefined;
  return (
    <AuthShell lang={lang} t={t.flow} path="/forgot">
      <div className={authCard}>
        <span className="grid size-12 place-items-center rounded-2xl bg-turmeric/25 text-ink shadow-[inset_0_1px_0_#fff]" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6zM12 15v2" />
          </svg>
        </span>
        <h1 className="mt-4 text-[1.65rem] font-extrabold leading-tight tracking-[-0.03em]">{t.forgot.title}</h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t.forgot.sub}</p>
        <div className="mt-6">
          <ForgotForm t={t.forgot} auth={t} lang={lang} initialEmail={email} />
        </div>
        <div className="-mx-6 -mb-6 mt-7 rounded-b-4xl bg-bg px-6 py-5 text-center sm:-mx-8 sm:-mb-8 sm:px-8">
          <Link href={localePath(lang, "/login")} className="-my-2 inline-flex items-center gap-1.5 py-2 text-sm font-bold text-ink underline underline-offset-4">
            <ArrowLeft className="size-4" />
            {t.forgot.back}
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
