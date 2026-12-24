import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { auth } from "@/auth";
import { planLabel } from "@/components/dash/PlanCards";
import { btnPrimary, btnSecondary, cardCls, StatusBadge } from "@/components/dash/ui";
import { cldUrl } from "@/lib/cld-url";
import { daysUntil, formatDate } from "@/lib/dates";
import { sellerPage } from "@/lib/dash";
import { fill, getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { formatLkMobile } from "@/lib/phone";
import { itemLimitFor } from "@/lib/services/item";
import { Click } from "@/models/Click";
import { Item } from "@/models/Item";
import { Plan } from "@/models/Plan";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.nav.home };
}

const ICON = {
  check: "m5 12 4.5 4.5L19 7",
  plus: "M12 5v14M5 12h14",
  shop: "M4 9h16l-1.5-4.5h-13zM5 9v10h14V9M9 19v-5h6v5",
  chart: "M5 20V10M12 20V4M19 20v-7",
  share: "M8.6 13.5l6.8 4M15.4 6.5l-6.8 4M18 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM8 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM18 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
} as const;

function Svg({ d, className = "size-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export default async function DashboardHome({ params }: PageProps<"/[lang]/dashboard">) {
  const { lang, stall, t } = await sellerPage((await params).lang, "/dashboard");
  const h = t.home;
  const [session, count, limit, clicks7, plan] = await Promise.all([
    auth(),
    Item.countDocuments({ stallId: stall._id }),
    itemLimitFor(stall),
    Click.countDocuments({ stallId: stall._id, itemId: { $exists: true }, createdAt: { $gte: new Date(Date.now() - 7 * 864e5) } }),
    stall.planId ? Plan.findById(stall.planId, { name: 1 }).lean() : null,
  ]);
  const first = session?.user?.name?.split(" ")[0] ?? "";
  const checks = [
    { label: h.checkWhatsapp, done: !!stall.whatsapp, href: "/dashboard/settings" },
    { label: h.checkLogo, done: !!stall.logoPublicId, href: "/dashboard/settings" },
    { label: h.checkItems, done: count > 0, href: count > 0 ? "/dashboard/items" : "/dashboard/items/new" },
  ];
  const done = checks.filter((c) => c.done).length;
  const live = stall.status === "active";
  const exp = stall.expiresAt ? new Date(stall.expiresAt) : null;
  const left = exp ? daysUntil(exp) : null;
  const billing = localePath(lang, "/dashboard/billing");
  // "Go live" = sign-up step 3: choose a package, pay, send the slip.
  const goLiveHref = localePath(lang, "/dashboard/go-live");
  const shopHref = live ? localePath(lang, `/${stall.slug}`) : localePath(lang, "/dashboard/preview");

  const quick = [
    { href: count < limit ? "/dashboard/items/new" : "/dashboard/items", label: h.addItem, icon: ICON.plus },
    { href: "/dashboard/settings", label: h.editShop, icon: ICON.shop },
    { href: "/dashboard/stats", label: h.viewStats, icon: ICON.chart },
    { href: "/dashboard/share", label: h.shareKit, icon: ICON.share },
  ];

  return (
    <div className="space-y-5">
      {/* hero */}
      <section className="rise relative overflow-hidden rounded-4xl bg-ink p-6 text-white shadow-[0_30px_60px_-30px_rgb(11_13_18/0.7)] sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-[radial-gradient(circle,rgb(245_183_0/0.45),transparent_65%)]" />
        <div className="relative flex items-center gap-4">
          <div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-turmeric ring-4 ring-white/10 sm:size-20">
            {stall.logoPublicId ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
              <img src={cldUrl(stall.logoPublicId, { w: 160, h: 160 })} alt="" className="size-full object-cover" />
            ) : (
              <span className="grid size-full place-items-center text-2xl font-extrabold text-ink">{stall.name.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-white/65">{fill(h.hi, { name: first }).trim()}</p>
            <h1 data-testid="stall-name" className="truncate text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
              {stall.name}
            </h1>
            <div className="mt-1.5 inline-flex rounded-full bg-white p-0.5">
              <StatusBadge status={stall.status} label={t.status[stall.status]} />
            </div>
          </div>
        </div>
        <div className="relative mt-5 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/55">{h.link}</p>
          <p data-testid="stall-link" className="mt-0.5 break-all text-lg font-bold">
            saappuwa.com/<span className="text-turmeric">{stall.slug}</span>
          </p>
          {!live && <p className="mt-0.5 text-xs text-white/60">{stall.status === "expired" ? h.linkClosed : h.linkDraft}</p>}
          {stall.whatsapp && <p className="mt-1 text-xs text-white/60">WhatsApp · {formatLkMobile(stall.whatsapp)}</p>}
        </div>
        <div className="relative mt-4 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:flex">
          <Link href={shopHref} data-testid="preview-link" className="press inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-sm font-bold text-ink transition-colors hover:bg-turmeric">
            <Svg d={ICON.eye} className="size-4" />
            {live ? h.openShop : h.preview}
          </Link>
          <Link href={localePath(lang, "/dashboard/share")} data-testid="share-kit" className="press inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-5 text-sm font-bold text-white ring-1 ring-white/20 transition-colors hover:bg-white/15">
            <Svg d={ICON.share} className="size-4" />
            {h.shareKit}
          </Link>
        </div>
      </section>

      {/* status */}
      {(stall.status === "draft" || stall.status === "pending_payment") && (
        <section className={cardCls}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">{h.checklist}</h2>
            <span className="text-sm font-semibold text-muted">{fill(h.doneOf, { done, total: checks.length })}</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-bg" aria-hidden>
            <div className="h-full rounded-full bg-wa transition-[width]" style={{ width: `${(done / checks.length) * 100}%` }} />
          </div>
          <ul className="mt-3 space-y-1">
            {checks.map((c) => (
              <li key={c.label}>
                <Link href={localePath(lang, c.href)} className="press flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-bg">
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full ${c.done ? "bg-wa text-white" : "bg-ink/8 text-transparent"}`} aria-hidden>
                    <Svg d={ICON.check} className="size-3.5" />
                  </span>
                  <span className={`flex-1 text-[15px] ${c.done ? "text-muted line-through" : "font-semibold"}`}>{c.label}</span>
                  {!c.done && <span className="text-ink/30" aria-hidden>→</span>}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={goLiveHref} data-testid="go-live" className={`${btnPrimary} mt-4 h-13 w-full text-[16px]`}>
            {h.goLive} →
          </Link>
          <p className="mt-2 text-center text-sm text-muted">{h.goLiveSoon}</p>
        </section>
      )}

      {live && exp && (
        <section data-testid="live-card" className={`${cardCls} flex flex-wrap items-center justify-between gap-3 ${left !== null && left <= 7 ? "!bg-turmeric/15" : ""}`}>
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-wa/15 text-wa-dark" aria-hidden>
              <Svg d={ICON.check} />
            </span>
            <div>
              <p className="font-bold">{fill(h.liveUntil, { date: formatDate(exp, lang) })}</p>
              {left !== null && left <= 7 && <p className="text-sm">{fill(h.expiresSoon, { days: Math.max(left, 0) })}</p>}
            </div>
          </div>
          {left !== null && left <= 7 && (
            <Link href={billing} className={`${btnPrimary} w-full sm:w-auto`}>
              {h.renew}
            </Link>
          )}
        </section>
      )}

      {stall.status === "payment_submitted" && (
        <section data-testid="review-card" className={`${cardCls} !bg-turmeric/15`}>
          <p className="font-bold">⏳ {h.inReview}</p>
          <Link href={billing} className={`${btnSecondary} mt-3 w-full sm:w-auto`}>
            {h.viewBilling}
          </Link>
        </section>
      )}

      {stall.status === "expired" && (
        <section className={`${cardCls} !bg-chili/5`}>
          <p className="font-bold text-chili">{fill(h.expiredOn, { date: formatDate(exp, lang) })}</p>
          <p className="mt-1 text-sm text-ink/70" data-testid="expired-safe">{h.expiredSafe}</p>
          <Link href={billing} className={`${btnPrimary} mt-3 w-full sm:w-auto`}>
            {h.renew}
          </Link>
        </section>
      )}

      {/* numbers */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Link href={localePath(lang, "/dashboard/items")} className={`${cardCls} lift press block`} style={{ "--i": 1 } as CSSProperties}>
          <p className="text-sm font-semibold text-muted">{h.kpiItems}</p>
          <p data-testid="item-count" className="mt-1 text-lg font-extrabold">
            {fill(h.itemsCount, { count, limit })}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg" aria-hidden>
            <div className={`h-full rounded-full ${count >= limit ? "bg-chili" : "bg-ink"}`} style={{ width: `${Math.min(100, (count / Math.max(1, limit)) * 100)}%` }} />
          </div>
        </Link>
        <Link href={localePath(lang, "/dashboard/stats")} className={`${cardCls} lift press block`} style={{ "--i": 2 } as CSSProperties}>
          <p className="text-sm font-semibold text-muted">{h.kpiClicks}</p>
          <p className="mt-1 text-3xl font-extrabold" data-testid="kpi-clicks">
            {clicks7}
          </p>
        </Link>
        <Link href={billing} className={`${cardCls} lift press col-span-2 block sm:col-span-1`} style={{ "--i": 3 } as CSSProperties}>
          <p className="text-sm font-semibold text-muted">{h.kpiPlan}</p>
          <p className="mt-1 text-lg font-extrabold">{plan ? planLabel(plan, t.billing) : h.noPlanYet}</p>
          {exp && <p className="text-xs text-muted">{fill(h.liveUntil, { date: formatDate(exp, lang) })}</p>}
        </Link>
      </section>

      {/* quick actions */}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-muted">{h.quick}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quick.map((q, i) => (
            <li key={q.href}>
              <Link href={localePath(lang, q.href)} className={`${cardCls} lift press group flex flex-col items-start gap-3 !p-4`} style={{ "--i": 4 + i } as CSSProperties}>
                <span className="grid size-10 place-items-center rounded-2xl bg-turmeric/20 text-ink transition-colors group-hover:bg-turmeric">
                  <Svg d={q.icon} />
                </span>
                <span className="text-sm font-bold">{q.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
