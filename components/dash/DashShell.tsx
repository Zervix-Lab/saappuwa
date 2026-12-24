import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/auth";
import { Wordmark } from "@/components/landing/Wordmark";
import { getActor } from "@/lib/auth-guards";
import { cldUrl } from "@/lib/cld-url";
import { getOwnStall } from "@/lib/dash";
import { getDict, localePath, type Locale } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { DashLangToggle, DashNav } from "./DashNav";
import { StatusBadge } from "./ui";

/**
 * Seller dashboard frame (matches the sign-up flow): studio background, header,
 * and on wide screens a sidebar with the shop card + navigation. On phones the
 * same navigation is a bottom tab bar. CSS only, no images beyond the logo.
 */
export async function DashShell({ lang, children }: { lang: Locale; children: ReactNode }) {
  const t = getDict(lang).dash;
  const actor = await getActor(); // cached per request
  const isAdmin = can.viewAdmin(actor);
  const stall = actor ? await getOwnStall(actor.id) : null; // cached (shared with the page)
  const live = stall?.status === "active";
  async function doSignOut() {
    "use server";
    await signOut({ redirectTo: localePath(lang) });
  }
  return (
    <div className="dash studio-bg min-h-svh pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-12">
      <header className="hdr glass-bar border-b border-white/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href={localePath(lang, "/dashboard")} aria-label={t.nav.menu} className="press inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60">
            <Wordmark className="text-[1.15rem] min-[360px]:text-2xl" />
          </a>
          <div className="flex items-center gap-1.5 min-[360px]:gap-2">
            {isAdmin && (
              <a href="/admin" className="press inline-flex min-h-9 items-center rounded-full bg-ink px-3.5 text-xs font-bold text-white">
                Admin
              </a>
            )}
            <DashLangToggle lang={lang} />
            <form action={doSignOut}>
              <button type="submit" className="press inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-2 text-sm font-semibold text-ink/65 transition-colors hover:bg-white hover:text-ink min-[360px]:px-3.5">
                {t.nav.signOut}
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:pt-6">
        <aside>
          <div className="lg:sticky lg:top-24 lg:space-y-4">
            {stall && (
              <div className="rise hidden rounded-3xl bg-white p-4 lg:block shadow-[0_18px_40px_-28px_rgb(15_23_42/0.45)] ring-1 ring-ink/5">
                <div className="flex items-center gap-3">
                  <div className="size-12 shrink-0 overflow-hidden rounded-2xl bg-turmeric ring-1 ring-ink/5">
                    {stall.logoPublicId ? (
                      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
                      <img src={cldUrl(stall.logoPublicId, { w: 96, h: 96 })} alt="" className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center text-lg font-extrabold">{stall.name.slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-bold leading-tight">{stall.name}</p>
                    <div className="mt-1">
                      <StatusBadge status={stall.status} label={t.status[stall.status]} />
                    </div>
                  </div>
                </div>
                <Link
                  href={live ? localePath(lang, `/${stall.slug}`) : localePath(lang, "/dashboard/preview")}
                  className="press mt-3 flex h-9 items-center justify-center gap-1.5 rounded-full bg-bg text-xs font-semibold text-ink/75 transition-colors hover:bg-turmeric/30 hover:text-ink"
                >
                  {live ? t.home.viewShop : t.home.preview} ↗
                </Link>
              </div>
            )}
            <DashNav lang={lang} t={t.nav} />
          </div>
        </aside>
        <main className="py-5 lg:py-0">{children}</main>
      </div>
    </div>
  );
}
