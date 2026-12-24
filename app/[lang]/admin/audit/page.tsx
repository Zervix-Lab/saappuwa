import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, compact, day, FilterBar, Pager, pageNum, str, tidyUrl } from "@/components/admin/bits";
import { cardCls } from "@/components/dash/ui";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { formatDate } from "@/lib/dates";
import { listAudit } from "@/lib/services/admin";

export const metadata: Metadata = { title: "Audit log" };

const targetHref = (type: string, id: string) => (type === "Payment" ? `/admin/payments/${id}` : type === "Stall" ? `/admin/stalls/${id}` : null);

/** Colour the action by what it does: removing / refusing red, creating / approving green, editing amber. */
const actionTone = (a: string) =>
  /delete|reject|(^|\.)suspend$/.test(a) ? "bg-chili/10 text-chili" : /approve|create|unsuspend/.test(a) ? "bg-wa/15 text-wa-dark" : /update/.test(a) ? "bg-turmeric/25 text-ink" : "bg-bg text-ink/70";

export default async function AdminAudit({ searchParams }: PageProps<"/[lang]/admin/audit">) {
  await requireSuperAdmin();
  const sp = await searchParams;
  tidyUrl("/admin/audit", sp);
  const page = pageNum(sp.page);
  const first = await listAudit("", 1, 1); // just the option lists (actions, target types)
  const action = str(sp.action).trim().slice(0, 40); // an exact action, or a prefix like "plan." (the service matches the start)
  const f = { target: first.targets.includes(str(sp.target)) ? str(sp.target) : "", actor: str(sp.actor).trim().slice(0, 80), from: day(sp.from), to: day(sp.to) };
  const q = str(sp.q).trim().slice(0, 40);
  const filters = compact({ q, action, ...f });
  const filtered = Object.keys(filters).length > 0;
  const { rows, total, pages, actions, targets } = await listAudit(action, page, 50, { ...f, q });

  return (
    <div className="space-y-4">
      <AdminHeader title="Audit log" sub="Who did what, newest first. Entries can't be edited." meta={`${total} entries`} />
      <FilterBar
        action="/admin/audit"
        q={q}
        placeholder="Search by target id"
        fields={[
          { name: "action", label: "Action", kind: "select", value: action, anyLabel: "All actions", options: actions.map((a) => ({ value: a, label: a })) },
          { name: "target", label: "About a", kind: "select", value: f.target, options: targets.map((t) => ({ value: t, label: t })) },
          { name: "actor", label: "Done by", kind: "text", value: f.actor, placeholder: "email, or “system”" },
          { name: "from", label: "From", kind: "date", value: f.from },
          { name: "to", label: "To", kind: "date", value: f.to },
        ]}
      />
      {rows.length === 0 ? (
        <p className={`${cardCls} text-center text-muted`}>No entries{filtered ? " match these filters" : ""}.</p>
      ) : (
        <ul className="space-y-2" data-testid="audit">
          {rows.map((r) => {
            const href = targetHref(r.targetType, r.targetId);
            return (
              <li key={r.id} className={`${cardCls} !p-4 text-sm sm:!p-4`}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${actionTone(r.action)}`}>{r.action}</span>
                    <span className="text-muted">by {r.actor}</span>
                  </p>
                  <span className="text-xs text-muted">{formatDate(r.createdAt, "en", true)}</span>
                </div>
                <p className="mt-1.5 break-all text-muted">
                  {r.targetType}{" "}
                  {href ? (
                    <Link href={href} className="font-medium text-ink underline underline-offset-2">
                      {r.targetId}
                    </Link>
                  ) : (
                    r.targetId
                  )}
                </p>
                {Object.keys(r.meta ?? {}).length > 0 && (
                  <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-bg p-3 text-xs">{JSON.stringify(r.meta, null, 1)}</pre>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Pager base="/admin/audit" page={page} pages={pages} params={filters} />
    </div>
  );
}
