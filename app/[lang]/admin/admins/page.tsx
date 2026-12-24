import type { Metadata } from "next";
import { AdminHeader, Avatar, H2, Pill } from "@/components/admin/bits";
import { cardCls } from "@/components/dash/ui";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { listAdmins } from "@/lib/services/admin";

export const metadata: Metadata = { title: "Admins" };

/** Read-only by design: admins are only created/removed with `npm run seed:admins` (spec: no UI to create admins). */
export default async function AdminAdmins() {
  await requireSuperAdmin();
  const admins = await listAdmins();
  return (
    <div className="max-w-2xl space-y-4">
      <AdminHeader title="Admins" sub="The people who can review payments and moderate shops." meta={`${admins.length} admin${admins.length === 1 ? "" : "s"}`} />
      <ul className="space-y-2" data-testid="admins">
        {admins.map((a) => (
          <li key={a.id} className={`${cardCls} flex items-center gap-3 !p-4 sm:!p-4`}>
            <Avatar text={a.name || a.email} tone={a.isSuperAdmin ? "bg-ink text-white" : "bg-turmeric/25"} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{a.email}</p>
              <p className="truncate text-sm text-muted">{a.name || "—"}</p>
            </div>
            <Pill tone={a.isSuperAdmin ? "bg-ink text-white" : "bg-bg text-ink"}>{a.isSuperAdmin ? "super admin" : "admin"}</Pill>
          </li>
        ))}
      </ul>
      <section className={`${cardCls} space-y-2 text-sm`}>
        <H2>Adding or removing admins</H2>
        <p className="text-muted">For safety there&apos;s no button for this. Set the emails in the server environment and run:</p>
        <pre className="overflow-x-auto rounded-2xl bg-ink p-4 text-xs leading-relaxed text-white">
          {`SUPER_ADMIN_EMAIL=you@gmail.com\nADMIN_EMAILS=partner@gmail.com\n\nnpm run seed:admins                    # promote\nnpm run seed:admins -- --demote-others # also remove unlisted admins`}
        </pre>
        <p className="text-muted">Changes apply on the person&apos;s next page load and are written to the audit log.</p>
      </section>
    </div>
  );
}
