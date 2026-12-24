import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Avatar, compact, day, FilterBar, Pager, Pill, pageNum, pick, str, tidyUrl } from "@/components/admin/bits";
import { cardCls } from "@/components/dash/ui";
import { requireAdmin } from "@/lib/auth-guards";
import { formatDate } from "@/lib/dates";
import { getDict } from "@/lib/i18n";
import { listAllPlans, listUsers, STALL_FILTERS, USER_ROLES, USER_SORTS } from "@/lib/services/admin";

export const metadata: Metadata = { title: "Users" };
const STATUS_LABEL = getDict("en").dash.status;

export default async function AdminUsers({ searchParams }: PageProps<"/[lang]/admin/users">) {
  await requireAdmin();
  const sp = await searchParams;
  tidyUrl("/admin/users", sp);
  const q = str(sp.q).trim().slice(0, 80);
  const page = pageNum(sp.page);
  const plans = await listAllPlans();
  const shopStatuses = STALL_FILTERS.filter((s) => s !== "all");
  const f = {
    role: pick(sp.role, USER_ROLES),
    plan: plans.some((p) => p.id === str(sp.plan)) ? str(sp.plan) : "",
    shopStatus: pick(sp.shopStatus, shopStatuses),
    verified: pick(sp.verified, ["yes", "no"] as const),
    login: pick(sp.login, ["google", "password"] as const),
    shop: pick(sp.shop, ["has", "none"] as const),
    from: day(sp.from),
    to: day(sp.to),
    sort: pick(sp.sort, USER_SORTS),
  };
  const filters = compact({ q, ...f });
  const filtered = Object.keys(filters).length > 0;
  const { rows, total, pages } = await listUsers(q, page, 30, f);

  return (
    <div className="space-y-4">
      <AdminHeader title="Users" sub="Everyone who signed up, newest first." meta={`${total} found`} />
      <FilterBar
        action="/admin/users"
        q={q}
        placeholder="Search email or name"
        fields={[
          { name: "role", label: "Role", kind: "select", value: f.role, options: [{ value: "seller", label: "Seller" }, { value: "admin", label: "Admin" }, { value: "super", label: "Super admin" }] },
          { name: "verified", label: "Email", kind: "select", value: f.verified, options: [{ value: "yes", label: "Confirmed" }, { value: "no", label: "Waiting for the code" }] },
          { name: "login", label: "Signs in with", kind: "select", value: f.login, options: [{ value: "google", label: "Google" }, { value: "password", label: "Email + password" }] },
          { name: "plan", label: "Package", kind: "select", value: f.plan, options: plans.map((p) => ({ value: p.id, label: p.name })) },
          { name: "shopStatus", label: "Shop status", kind: "select", value: f.shopStatus, options: shopStatuses.map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
          { name: "shop", label: "Shop", kind: "select", value: f.shop, options: [{ value: "has", label: "Has a shop" }, { value: "none", label: "No shop yet" }] },
          { name: "from", label: "Joined from", kind: "date", value: f.from },
          { name: "to", label: "Joined to", kind: "date", value: f.to },
          { name: "sort", label: "Sort by", kind: "select", value: f.sort, anyLabel: "Newest first", options: [{ value: "oldest", label: "Oldest first" }, { value: "email", label: "Email A–Z" }, { value: "name", label: "Name A–Z" }] },
        ]}
      />
      {rows.length === 0 ? (
        <p className={`${cardCls} text-center text-muted`}>No users match{filtered ? " these filters" : ""}.</p>
      ) : (
        <ul className="space-y-2" data-testid="users">
          {rows.map((u) => (
            <li key={u.id} className={`${cardCls} grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 !p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:!p-4`}>
              <Avatar text={u.name || u.email} tone={u.role === "admin" ? "bg-ink text-white" : "bg-turmeric/25"} />
              <div className="min-w-0">
                <p className="truncate font-bold">{u.email}</p>
                <p className="text-sm leading-snug text-muted">
                  {u.name || "—"} · joined {formatDate(u.joined, "en")}
                </p>
              </div>
              <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
                {u.role === "admin" && <Pill tone="bg-ink text-white">{u.isSuperAdmin ? "super admin" : "admin"}</Pill>}
                {u.stall ? (
                  <Link href={`/admin/stalls/${u.stall.id}`} className="rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-ink/12 hover:bg-bg">
                    /{u.stall.slug} →
                  </Link>
                ) : (
                  <span className="rounded-full bg-bg px-3 py-1 text-xs font-medium text-muted">no shop</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager base="/admin/users" page={page} pages={pages} params={filters} />
    </div>
  );
}
