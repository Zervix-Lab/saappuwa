import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { AuthShell, BrandPanel, authCard } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { GoogleG } from "@/components/auth/RegisterForm";
import { safeCallback } from "@/lib/auth-guards";
import { GOOGLE_AUTH } from "@/lib/constants";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const t = getDict(asLocale((await params).lang)).auth;
  return { title: t.metaTitle, robots: { index: false, follow: false } };
}

/** Sellers sign in with Google or email + password. Buyers never need an account. */
export default async function LoginPage({ params, searchParams }: PageProps<"/[lang]/login">) {
  const lang = asLocale((await params).lang);
  const t = getDict(lang).auth;
  const sp = await searchParams;
  const callback = safeCallback(typeof sp.callbackUrl === "string" ? sp.callbackUrl : undefined, localePath(lang, "/dashboard"));
  const error = typeof sp.error === "string" ? sp.error : null;
  // Auth.js: a Google login whose email belongs to a password account (we don't auto-link).
  const errorText = error === "OAuthAccountNotLinked" ? t.notLinked : error ? t.error : null;

  const session = await auth();
  if (session?.user) redirect(callback);

  async function continueWithGoogle() {
    "use server";
    await signIn("google", { redirectTo: callback });
  }

  return (
    <AuthShell lang={lang} t={t.flow} path="/login" aside={<BrandPanel t={t.flow} back />}>
      <div className={authCard}>
        <span className="grid size-12 place-items-center rounded-2xl bg-turmeric/25 text-ink shadow-[inset_0_1px_0_#fff]" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10" />
          </svg>
        </span>
        <h1 className="mt-4 text-[1.65rem] font-extrabold leading-tight tracking-[-0.03em]">{t.title}</h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t.sub}</p>

        {errorText && (
          <p role="alert" className="mt-5 rounded-2xl bg-chili/10 px-4 py-3 text-sm font-medium text-chili">
            {errorText}
          </p>
        )}

        {GOOGLE_AUTH && (
        <>
        <form action={continueWithGoogle} className="mt-6">
          <button
            type="submit"
            className="flex h-13 w-full items-center justify-center gap-3 rounded-full bg-white text-[16px] font-semibold ring-1 ring-ink/15 shadow-[0_10px_24px_-16px_rgb(15_23_42/0.5)] transition-transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
          >
            <GoogleG />
            {t.google}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs font-semibold text-muted" aria-hidden>
          <span className="h-px flex-1 bg-line" />
          {t.orEmail}
          <span className="h-px flex-1 bg-line" />
        </div>
        </>
        )}
        <div className={GOOGLE_AUTH ? undefined : "mt-6"}>
          <LoginForm t={t} lang={lang} callbackUrl={callback} />
        </div>

        <div className="-mx-6 -mb-6 mt-7 rounded-b-4xl bg-bg px-6 py-5 text-center sm:-mx-8 sm:-mb-8 sm:px-8">
          <p className="text-sm text-ink/80">
            {t.noAccount}{" "}
            <Link href={localePath(lang, "/register")} className="font-bold text-ink underline underline-offset-4">
              {t.registerLink}
            </Link>
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">{t.legal}</p>
        </div>
      </div>
    </AuthShell>
  );
}
