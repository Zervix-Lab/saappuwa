import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Avatar, compact, day, FilterBar, FilterTabs, Pager, pageNum, pick, str, tidyUrl } from "@/components/admin/bits";
import { cardCls, StatusBadge } from "@/components/dash/ui";
import { requireAdmin } from "@/lib/auth-guards";
import { formatDate } from "@/lib/dates";
import { getDict } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/constants";
import { listAllPlans, listStalls, STALL_EXPIRY, STALL_FILTERS, STALL_SORTS, type StallFilter } from "@/lib/services/admin";

export const metadata: Metadata = { title: "Shops" };
const LABEL = getDict("en").dash.status;
const CATEGORY = getDict("en").dash.categories;

export default async function AdminStalls({ searchParams }: PageProps<"/[lang]/admin/stalls">) {
  await requireAdmin();
  const sp = await searchParams;
  tidyUrl("/admin/stalls", sp);
  const status = (STALL_FILTERS as readonly string[]).includes(str(sp.status)) ? (str(sp.status) as StallFilter) : "all";
  const q = str(sp.q).trim().slice(0, 60);
  const page = pageNum(sp.page);
  const plans = await listAllPlans();
  const f = {
    category: pick(sp.category, CATEGORIES),
    city: str(sp.city).trim().slice(0, 40),
    plan: plans.some((p) => p.id === str(sp.plan)) ? str(sp.plan) : "",
    expiry: pick(sp.expiry, STALL_EXPIRY),
    from: day(sp.from),
    to: day(sp.to),
    sort: pick(sp.sort, STALL_SORTS),
  };
  const filters = compact({ q, ...f });
  const filtered = Object.keys(filters).length > 0;
  const { rows, total, pages } = await listStalls(status, q, page, 30, f);

  return (
    <div className="space-y-4">
      <AdminHeader title="Shops" sub="Every seller's shop. Open one to suspend or delete it." meta={`${total} found`} />
      <FilterBar
        action="/admin/stalls"
        q={q}
        placeholder="Search shop name, link or owner email"
        hidden={{ status }}
        fields={[
          { name: "category", label: "Category", kind: "select", value: f.category, options: CATEGORIES.map((c) => ({ value: c, label: CATEGORY[c] })) },
          { name: "city", label: "City", kind: "text", value: f.city, placeholder: "e.g. Kandy" },
          { name: "plan", label: "Package", kind: "select", value: f.plan, options: plans.map((p) => ({ value: p.id, label: p.name })) },
          { name: "expiry", label: "Paid time ends", kind: "select", value: f.expiry, options: [{ value: "7", label: "Within 7 days" }, { value: "30", label: "Within 30 days" }, { value: "past", label: "Already ended" }] },
          { name: "from", label: "Created from", kind: "date", value: f.from },
          { name: "to", label: "Created to", kind: "date", value: f.to },
          { name: "sort", label: "Sort by", kind: "select", value: f.sort, anyLabel: "Newest first", options: [{ value: "oldest", label: "Oldest first" }, { value: "name", label: "Name A–Z" }, { value: "expiry", label: "Ending soonest" }] },
        ]}
      />
      <FilterTabs base="/admin/stalls" current={status} extra={filters} options={STALL_FILTERS.map((s) => ({ value: s, label: s === "all" ? "All" : LABEL[s] }))} />
      {rows.length === 0 ? (
        <p className={`${cardCls} text-center text-muted`}>No shops match{filtered ? " these filters" : ""}.</p>
      ) : (
        <ul className="space-y-2" data-testid="stalls">
          {rows.map((s) => (
            <li key={s.id}>
              <Link href={`/admin/stalls/${s.id}`} className={`${cardCls} flex items-center gap-3 !p-4 transition-shadow hover:shadow-[0_22px_44px_-26px_rgb(15_23_42/0.55)] sm:!p-4`}>
                <Avatar text={s.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.name}</p>
                  <p className="text-sm leading-snug text-muted">
                    /{s.slug} · {s.owner}
                    {s.city ? ` · ${s.city}` : ""}
                    {s.expiresAt ? ` · until ${formatDate(s.expiresAt, "en")}` : ""}
                  </p>
                </div>
                <StatusBadge status={s.status} label={LABEL[s.status as keyof typeof LABEL] ?? s.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager base="/admin/stalls" page={page} pages={pages} params={{ status, ...filters }} />
    </div>
  );
}
