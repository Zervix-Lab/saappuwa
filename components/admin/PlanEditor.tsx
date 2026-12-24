"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { deletePlanAction, savePlanAction } from "@/app/[lang]/admin/actions";
import { Alert, btnDanger, btnPrimary, inputCls, Spinner } from "@/components/dash/ui";
import { adminErr } from "./errors";

export type PlanRow = { id: string; name: string; priceLKR: number; durationDays: number; maxItems: number; features: string[]; isActive: boolean; sort: number; payments: number };

/** One plan's edit form (or the "new plan" form when `plan` is null). */
export function PlanEditor({ plan }: { plan: PlanRow | null }) {
  const router = useRouter();
  const [v, setV] = useState({
    name: plan?.name ?? "",
    priceLKR: String(plan?.priceLKR ?? ""),
    durationDays: String(plan?.durationDays ?? 30),
    maxItems: String(plan?.maxItems ?? 25),
    features: (plan?.features ?? []).join("\n"),
    isActive: plan?.isActive ?? true,
    sort: String(plan?.sort ?? 0),
  });
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v, val: string | boolean) => setV((c) => ({ ...c, [k]: val }));
  const p = `plan-${plan?.id ?? "new"}`; // ids must not start with a digit (CSS selectors)

  function submit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await savePlanAction(plan?.id ?? null, v);
      if (r.ok) {
        setMsg({ tone: "ok", text: plan ? "Saved." : "Plan created." });
        if (!plan) setV((c) => ({ ...c, name: "", priceLKR: "", features: "" }));
        router.refresh();
      } else setMsg({ tone: "error", text: adminErr(r.error) });
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3" data-testid={`plan-${plan?.name ?? "new"}`}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="col-span-2 text-sm font-semibold">
          Name
          <input className={`${inputCls} mt-1`} id={`${p}-name`} value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={40} required />
        </label>
        <label className="text-sm font-semibold">
          Price (Rs.)
          <input className={`${inputCls} mt-1`} id={`${p}-price`} inputMode="numeric" value={v.priceLKR} onChange={(e) => set("priceLKR", e.target.value)} required />
        </label>
        <label className="text-sm font-semibold">
          Days
          <input className={`${inputCls} mt-1`} id={`${p}-days`} inputMode="numeric" value={v.durationDays} onChange={(e) => set("durationDays", e.target.value)} required />
        </label>
        <label className="text-sm font-semibold">
          Max items
          <input className={`${inputCls} mt-1`} id={`${p}-items`} inputMode="numeric" value={v.maxItems} onChange={(e) => set("maxItems", e.target.value)} required />
        </label>
        <label className="text-sm font-semibold">
          Sort
          <input className={`${inputCls} mt-1`} inputMode="numeric" value={v.sort} onChange={(e) => set("sort", e.target.value)} />
        </label>
        <label className="col-span-2 flex items-center gap-2 self-end pb-3 text-sm font-semibold">
          <input type="checkbox" checked={v.isActive} onChange={(e) => set("isActive", e.target.checked)} className="size-5 accent-ink" /> Active (sellers can choose it)
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Features (one per line, shown on English pages; savings % is calculated automatically)
        <textarea className={`${inputCls} mt-1 min-h-20`} value={v.features} onChange={(e) => set("features", e.target.value)} />
      </label>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={btnPrimary} disabled={pending}>
          {pending ? <Spinner /> : null} {plan ? "Save plan" : "Create plan"}
        </button>
        {plan && (
          <button
            type="button"
            className={`${btnDanger} bg-white`}
            disabled={pending}
            title={plan.payments ? "Has payments: deactivate instead" : undefined}
            onClick={() =>
              confirm(`Delete plan "${plan.name}"?`) &&
              start(async () => {
                const r = await deletePlanAction(plan.id);
                if (r.ok) router.refresh();
                else setMsg({ tone: "error", text: adminErr(r.error) });
              })
            }
          >
            Delete
          </button>
        )}
        {plan && <span className="text-xs text-muted">{plan.payments} payment(s)</span>}
      </div>
    </form>
  );
}
