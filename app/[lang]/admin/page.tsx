import Link from "next/link";
import { AdminHeader } from "@/components/admin/bits";
import { cardCls } from "@/components/dash/ui";
import { requireAdmin } from "@/lib/auth-guards";
import { GO_LIVE_HOURS } from "@/lib/constants";
import { can } from "@/lib/permissions";
import { adminOverview, paymentSummary } from "@/lib/services/admin";

const ICON = {
  pay: "M3 7h18v10H3zM3 10h18M7 15h3",
  shop: "M4 9h16l-1.5-4.5h-13zM5 9v10h14V9M9 19v-5h6v5",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c.7-3.5 3.8-5 8-5s7.3 1.5 8 5",
};

export default async function AdminOverview() {
  const actor = await requireAdmin();
  const [o, sum] = await Promise.all([adminOverview(), paymentSummary()]);
  const tiles = [
    { label: "Pending payments", value: o.pending, href: "/admin/payments?status=pending", hot: o.pending > 0, id: "pending", icon: ICON.pay, box: "bg-turmeric/25" },
    { label: "Live shops", value: o.active, href: "/admin/stalls?status=active", id: "active", icon: ICON.shop, box: "bg-wa/15 text-wa-dark" },
    { label: "Expiring in 7 days", value: o.expiring, href: "/admin/stalls?status=active", id: "expiring", icon: ICON.clock, box: "bg-chili/10 text-chili" },
    { label: "New sellers this week", value: o.newSellers, href: "/admin/users", id: "new", icon: ICON.user, box: "bg-ink/6" },
  ];
  const perms = Object.entries(can).map(([name, check]) => [name, check(actor)] as const);

  return (
    <div className="space-y-5">
      <AdminHeader title="Overview" sub="How Saappuwa is doing right now." />

      {o.pending > 0 ? (
        <Link
          href="/admin/payments?status=pending"
          className="flex items-center justify-between gap-3 rounded-3xl bg-ink p-5 text-white shadow-[0_28px_60px_-30px_rgb(11_13_18/0.85)] transition-transform hover:-translate-y-0.5"
        >
          <span className="min-w-0">
            <span className="block text-lg font-extrabold tracking-[-0.02em]">
              {o.pending} {o.pending === 1 ? "payment is" : "payments are"} waiting
            </span>
            <span className={`mt-0.5 block text-sm ${sum.overdue ? "font-semibold text-turmeric" : "text-white/70"}`}>
              {sum.overdue ? `${sum.overdue} waiting longer than ${GO_LIVE_HOURS} hours: check those first` : `Sellers are told their shop goes live within ${GO_LIVE_HOURS} hours`}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink">Review →</span>
        </Link>
      ) : (
        <p className="rounded-3xl bg-wa/10 px-5 py-4 text-sm font-semibold text-wa-dark">✓ No payments are waiting. Nice work.</p>
      )}

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.id}>
            <Link href={t.href} className={`${cardCls} block h-full !p-4 transition-shadow hover:shadow-[0_22px_44px_-26px_rgb(15_23_42/0.55)] sm:!p-5 ${t.hot ? "!ring-2 !ring-turmeric" : ""}`}>
              <span className={`grid size-9 place-items-center rounded-xl ${t.box}`} aria-hidden>
                <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={t.icon} />
                </svg>
              </span>
              <p data-testid={`tile-${t.id}`} className="mt-3 text-[2rem] font-extrabold leading-none tracking-[-0.04em]">
                {t.value}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-muted">{t.label}</p>
            </Link>
          </li>
        ))}
      </ul>

      <section className={cardCls}>
        <h2 className="font-extrabold tracking-[-0.02em]">Your permissions</h2>
        <p className="mt-0.5 text-sm text-muted">{actor.isSuperAdmin ? "You're the super admin: you can do everything." : "You're an admin: you can review payments and moderate shops."}</p>
        <ul data-testid="perms" className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {perms.map(([name, ok]) => (
            <li key={name} className="flex justify-between gap-4 rounded-xl bg-bg px-3 py-2">
              <span className="text-muted">{name}</span>
              <span className={ok ? "font-semibold text-wa-dark" : "text-ink/40"}>{ok ? "allowed" : "no"}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
