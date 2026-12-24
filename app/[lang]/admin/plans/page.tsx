import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/bits";
import { PlanEditor } from "@/components/admin/PlanEditor";
import { cardCls } from "@/components/dash/ui";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { listAllPlans } from "@/lib/services/admin";
import { formatRs } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Plans" };

/** Super admin: plan CRUD. Price changes apply to NEW payments; pending ones keep their submitted amount. */
export default async function AdminPlans() {
  await requireSuperAdmin();
  const plans = await listAllPlans();
  return (
    <div className="space-y-4">
      <AdminHeader title="Plans" sub="Price changes apply to new payments only. Plans with payments can be deactivated but not deleted." meta={`${plans.length} plan${plans.length === 1 ? "" : "s"}`} />
      {plans.map((p) => (
        <section key={p.id} className={`${cardCls} ${p.isActive ? "" : "opacity-75"}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 items-center gap-3">
              <h2 className="text-lg font-extrabold tracking-[-0.02em]">{p.name}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.isActive ? "bg-wa/15 text-wa-dark" : "bg-ink/8 text-ink/60"}`}>{p.isActive ? "active" : "inactive"}</span>
            </div>
            <p className="text-sm text-muted">
              <strong className="text-lg font-extrabold tracking-[-0.02em] text-ink">Rs. {formatRs(p.priceLKR)}</strong> · {p.durationDays} days · up to {p.maxItems} items
            </p>
          </div>
          <PlanEditor plan={p} />
        </section>
      ))}
      <section className={`${cardCls} !bg-white/60 !ring-2 !ring-dashed !ring-ink/15`}>
        <h2 className="mb-4 text-lg font-extrabold tracking-[-0.02em]">+ New plan</h2>
        <PlanEditor plan={null} />
      </section>
    </div>
  );
}
