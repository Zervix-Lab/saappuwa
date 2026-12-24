import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell, BrandPanel, authCard } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { planLabel } from "@/components/dash/PlanCards";
import { getActor } from "@/lib/auth-guards";
import { fill, getDict, localePath } from "@/lib/i18n";
import { asLocale, pageMetadata } from "@/lib/i18n/meta";
import { listPlans } from "@/lib/services/billing";
import { SLUG_RE } from "@/lib/slug-core";

export async function generateMetadata({ params }: PageProps<"/[lang]/register">): Promise<Metadata> {
  return { ...pageMetadata((await params).lang, "register"), robots: { index: true, follow: true } };
}

/**
 * "Start a Saappuwa": pick a monthly package, then account details (or Google).
 * The landing's link demo passes ?shop=<slug>, which pre-fills the shop link
 * later. Signed-in users skip ahead.
 */
export default async function RegisterPage({ params, searchParams }: PageProps<"/[lang]/register">) {
  const lang = asLocale((await params).lang);
  const sp = await searchParams;
  const pkg = Number(Array.isArray(sp.pkg) ? sp.pkg[0] : sp.pkg);
  const raw = (Array.isArray(sp.shop) ? sp.shop[0] : sp.shop)?.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
  const slug = raw && SLUG_RE.test(raw) ? raw : undefined;
  if (await getActor()) redirect(localePath(lang, "/dashboard/onboarding") + (slug ? `?slug=${slug}` : ""));

  const d = getDict(lang);
  const t = d.auth;
  // `?pkg=<price>` (from the landing page) only PRESELECTS a package for step 3; it is chosen and paid for there.
  const picked = pkg ? (await listPlans()).find((p) => p.priceLKR === pkg) : undefined;
  const qs = new URLSearchParams({ ...(slug && { shop: slug }), ...(picked && { pkg: String(pkg) }) }).toString();
  const login = localePath(lang, "/login") + (slug ? `?callbackUrl=${encodeURIComponent(localePath(lang, `/dashboard/onboarding?slug=${slug}`))}` : "");

  return (
    <AuthShell lang={lang} t={t.flow} path={`/register${qs ? `?${qs}` : ""}`} step={0} aside={<BrandPanel t={t.flow} step={0} />}>
      <div className={authCard}>
        <span className="grid size-12 place-items-center rounded-2xl bg-turmeric/25 text-ink shadow-[inset_0_1px_0_#fff]" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9.5 5.5 4h13L20 9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12.5V20h13v-7.5M10 20v-4.5h4V20" />
          </svg>
        </span>
        <h1 className="mt-4 text-[1.65rem] font-extrabold leading-tight tracking-[-0.03em]">{t.reg.title}</h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t.reg.sub}</p>
        {slug && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-turmeric/15 px-4 py-1.5 text-sm font-semibold">
            <span className="size-2 rounded-full bg-wa" aria-hidden />
            saappuwa.com/{slug}
          </p>
        )}
        {picked && (
          <p data-testid="pkg-picked" className="mt-3 flex items-center gap-2 rounded-2xl bg-bg px-4 py-2.5 text-sm font-medium">
            <span className="text-wa-dark" aria-hidden>
              ✓
            </span>
            {fill(t.reg.pkgPicked, { plan: planLabel(picked, d.dash.billing) })}
          </p>
        )}
        <div className="mt-6">
          <RegisterForm t={t} lang={lang} slug={slug} planId={picked?.id} />
        </div>
        <div className="-mx-6 -mb-6 mt-7 rounded-b-4xl bg-bg px-6 py-5 text-center sm:-mx-8 sm:-mb-8 sm:px-8">
          <p className="text-sm text-ink/80">
            {t.reg.haveAccount}{" "}
            <Link href={login} className="font-bold text-ink underline underline-offset-4">
              {t.reg.signInLink}
            </Link>
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">{t.legal}</p>
        </div>
      </div>
    </AuthShell>
  );
}
