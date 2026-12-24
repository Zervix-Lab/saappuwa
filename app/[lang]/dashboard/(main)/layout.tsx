import { headers } from "next/headers";
import { DashShell } from "@/components/dash/DashShell";
import { sellerPage } from "@/lib/dash";
import { asLocale } from "@/lib/i18n/meta";

/**
 * Runs before anything streams, so signed-out visitors get a real 307 to
 * /login?callbackUrl=<exact page> (proxy.ts passes the URL) and sellers
 * without a stall go to onboarding. Pages still call sellerPage() themselves:
 * layouts alone never protect pages.
 */
export default async function DashMainLayout({ children, params }: LayoutProps<"/[lang]/dashboard">) {
  const lang = asLocale((await params).lang);
  // sellerPage() adds the locale prefix itself, so strip it from the raw URL.
  const here = ((await headers()).get("x-saappuwa-path") ?? "/dashboard").replace(/^\/si(?=\/|$)/, "") || "/dashboard";
  await sellerPage(lang, here);
  return <DashShell lang={lang}>{children}</DashShell>;
}
