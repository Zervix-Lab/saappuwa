import type { Metadata } from "next";
import Link from "next/link";
import { compact, day, FilterBar, FilterTabs, Pager, PAY_TONE, Pill, pageNum, pick, str, tidyUrl } from "@/components/admin/bits";
import { cardCls } from "@/components/dash/ui";
import { requireAdmin } from "@/lib/auth-guards";
import { GO_LIVE_HOURS } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { listAllPlans, listPayments, PAYMENT_FILTERS, PAYMENT_SORTS, paymentSummary, type PaymentFilter } from "@/lib/services/admin";
import { PAYMENT_METHODS } from "@/lib/constants";
import { formatRs } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Payments" };

const METHOD_LABEL = { online_transfer: "online transfer", bank_deposit: "bank deposit" } as const;
const waitedHours = (since: Date) => Math.floor((Date.now() - new Date(since).getTime()) / 36e5);

/** How long a pending payment has waited: green under half the promised time, amber, then red past it. */
function Waiting({ since }: { since: Date }) {
  const h = waitedHours(since);
  if (h >= GO_LIVE_HOURS)
    return (
      <span data-testid="overdue" className="inline-flex items-center gap-1 rounded-full bg-chili/10 px-2.5 py-0.5 text-xs font-bold text-chili">
        ⏰ Waiting {h}h
      </span>
    );
  const tone = h >= GO_LIVE_HOURS / 2 ? "bg-turmeric/25 text-ink" : "bg-wa/15 text-wa-dark";
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{h < 1 ? "just now" : `${h}h ago`}</span>;
}

function Tile({ label, value, sub, tone = "" }: { label: string; value: string | number; sub?: string; tone?: string }) {
  return (
    <div className={`${cardCls} min-w-0 !p-4 ${tone}`}>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-[-0.03em]">{value}</p>
      {sub && <p className="mt-0.5 text-xs leading-snug text-muted">{sub}</p>}
    </div>
  );
}

export default async function AdminPayments({ searchParams }: PageProps<"/[lang]/admin/payments">) {
  await requireAdmin();
  const sp = await searchParams;
  tidyUrl("/admin/payments", sp);
  const status = (PAYMENT_FILTERS as readonly string[]).includes(str(sp.status)) ? (str(sp.status) as PaymentFilter) : "pending";
  const page = pageNum(sp.page);
  const plans = await listAllPlans();
  // every filter is validated here and again in the service; invalid values simply drop out
  const f = {
    q: str(sp.q).trim().slice(0, 60),
    method: pick(sp.method, PAYMENT_METHODS),
    plan: plans.some((p) => p.id === str(sp.plan)) ? str(sp.plan) : "",
    from: day(sp.from),
    to: day(sp.to),
    overdue: str(sp.overdue) === "1" ? "1" : "",
    sort: pick(sp.sort, PAYMENT_SORTS),
  };
  const filters = compact(f);
  const filtered = Object.keys(filters).length > 0;
  const [{ rows, total, pages }, sum] = await Promise.all([listPayments(status, page, 30, { ...f, overdue: !!f.overdue }), paymentSummary()]);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">Payments</h1>
          <p className="mt-1 text-[15px] text-muted">Check the slip, then approve or reject. Sellers are told their shop goes live within {GO_LIVE_HOURS} hours.</p>
        </div>
        <span className="shrink-0 pb-1 text-sm text-muted">{total} {filtered ? "found" : "total"}</span>
      </div>

      <section className="grid grid-cols-3 gap-3" aria-label="Summary">
        <Tile label="Waiting" value={sum.pending} sub="to check" />
        <Tile
          label={`Over ${GO_LIVE_HOURS}h`}
          value={sum.overdue}
          sub={sum.overdue ? "check first" : "all on time"}
          tone={sum.overdue ? "!bg-chili/5 !ring-chili/30 [&_p:nth-child(2)]:text-chili" : ""}
        />
        <Tile label="Approved · 7 days" value={sum.approvedWeek.count} sub={`Rs. ${formatRs(sum.approvedWeek.amountLKR)}`} />
      </section>

      <FilterTabs
        base="/admin/payments"
        current={status}
        extra={filters}
        options={[
          { value: "pending", label: "Pending" },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Rejected" },
          { value: "all", label: "All" },
        ]}
      />
      <FilterBar
        action="/admin/payments"
        q={f.q}
        placeholder="Search shop, reference or sender name"
        hidden={{ status }}
        fields={[
          { name: "method", label: "Paid by", kind: "select", value: f.method, options: [{ value: "online_transfer", label: "Online transfer" }, { value: "bank_deposit", label: "Bank deposit" }] },
          { name: "plan", label: "Package", kind: "select", value: f.plan, options: plans.map((p) => ({ value: p.id, label: p.name })) },
          { name: "overdue", label: "Waiting time", kind: "select", value: f.overdue, anyLabel: "All", options: [{ value: "1", label: `Over ${GO_LIVE_HOURS}h (pending only)` }] },
          { name: "from", label: "Submitted from", kind: "date", value: f.from },
          { name: "to", label: "Submitted to", kind: "date", value: f.to },
          { name: "sort", label: "Sort by", kind: "select", value: f.sort, anyLabel: "Default", options: [{ value: "oldest", label: "Oldest first" }, { value: "newest", label: "Newest first" }, { value: "amount_desc", label: "Highest amount" }, { value: "amount_asc", label: "Lowest amount" }] },
        ]}
      />
      {rows.length === 0 ? (
        <p className={`${cardCls} text-center text-muted`}>{filtered ? "No payments match these filters." : status === "pending" ? "No payments waiting. 🎉" : "Nothing here."}</p>
      ) : (
        <ul className="space-y-2" data-testid="payments">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/payments/${r.id}`} className={`${cardCls} grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 !p-4 transition-shadow hover:shadow-[0_22px_44px_-26px_rgb(15_23_42/0.55)] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:!p-4`}>
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-turmeric/25 text-lg font-extrabold" aria-hidden>
                  {(r.shop?.name ?? "?").slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-bold">
                    {r.shop?.name ?? "(deleted shop)"} <span className="font-normal text-muted">· {r.shop ? `/${r.shop.slug}` : ""}</span>
                  </p>
                  <p className="text-sm text-muted">
                    {r.plan}
                    {r.method && <> · {METHOD_LABEL[r.method]}</>} · {formatDate(r.createdAt, "en", true)}
                    {r.reference && (
                      <>
                        {" "}
                        · ref <span className={r.duplicate ? "font-semibold text-chili" : ""}>{r.reference}</span>
                      </>
                    )}
                  </p>
                  {r.duplicate && <p className="text-xs font-semibold text-chili">⚠ Reference used on another payment</p>}
                  {r.reviewedBy && <p className="text-xs text-muted">Reviewed by {r.reviewedBy}</p>}
                </div>
                <div className="col-span-2 flex items-center justify-between gap-2 border-t border-line pt-2 sm:col-span-1 sm:flex-col sm:items-end sm:gap-1.5 sm:border-0 sm:pt-0">
                  <p className="text-lg font-extrabold tracking-[-0.02em]">Rs. {formatRs(r.amountLKR)}</p>
                  {r.status === "pending" ? <Waiting since={r.createdAt} /> : <Pill tone={PAY_TONE[r.status]}>{r.status}</Pill>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager base="/admin/payments" page={page} pages={pages} params={{ status, ...filters }} />
    </div>
  );
}
