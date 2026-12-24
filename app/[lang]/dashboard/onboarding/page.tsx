import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PLAN_COOKIE } from "@/lib/constants";
import { AuthShell } from "@/components/auth/AuthShell";
import { OnboardingWizard } from "@/components/dash/OnboardingWizard";
import { requireUser } from "@/lib/auth-guards";
import { getOwnStall } from "@/lib/dash";
import { getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { formatLkMobile } from "@/lib/phone";
import { rememberPreferredPlan } from "@/lib/services/account";
import { User } from "@/models/User";
import { SLUG_RE } from "@/lib/slug-core";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/onboarding">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.onboarding.title };
}

export default async function OnboardingPage({ params, searchParams }: PageProps<"/[lang]/dashboard/onboarding">) {
  const lang = asLocale((await params).lang);
  const raw = (await searchParams).slug;
  const preset = (Array.isArray(raw) ? raw[0] : raw)?.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
  const presetSlug = preset && SLUG_RE.test(preset) ? preset : undefined;
  const self = localePath(lang, "/dashboard/onboarding") + (presetSlug ? `?slug=${presetSlug}` : "");

  const actor = await requireUser(self);
  const own = await getOwnStall(actor.id);
  if (own) redirect(localePath(lang, "/dashboard"));
  if (actor.role === "admin") redirect("/admin"); // admins don't set up a shop
  // Package chosen on the register page before a Google sign-up (cookie set by googleRegisterAction).
  await rememberPreferredPlan(actor.id, (await cookies()).get(PLAN_COOKIE)?.value);
  const me = await User.findById(actor.id, { phone: 1 }).lean();

  const d = getDict(lang);
  return (
    <AuthShell lang={lang} t={d.auth.flow} path={`/dashboard/onboarding${presetSlug ? `?slug=${presetSlug}` : ""}`} step={1} wide>
      <OnboardingWizard t={d.dash} lang={lang} presetSlug={presetSlug} presetWhatsapp={me?.phone ? formatLkMobile(me.phone) : undefined} />
    </AuthShell>
  );
}
