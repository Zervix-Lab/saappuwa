import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/auth";
import { Wordmark } from "@/components/landing/Wordmark";
import { can, type Actor } from "@/lib/permissions";
import { AdminNav } from "./AdminNav";

export function AdminShell({ actor, email, pending, children }: { actor: Actor; email: string; pending: number; children: ReactNode }) {
  async function doSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }
  const items = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/payments", label: "Payments", badge: pending },
    { href: "/admin/stalls", label: "Shops" },
    { href: "/admin/users", label: "Users" },
    ...(can.editPlans(actor)
      ? [
          { href: "/admin/plans", label: "Plans" },
          { href: "/admin/bank", label: "Bank" },
          { href: "/admin/admins", label: "Admins" },
          { href: "/admin/audit", label: "Audit log" },
        ]
      : []),
  ];
  return (
    <div className="dash studio-bg min-h-svh pb-12">
      <header className="hdr glass-bar border-b border-line">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <Link href="/admin" className="press flex min-h-11 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60">
            <Wordmark className="text-xl" />
            <span className="hidden rounded-full bg-ink px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white min-[380px]:inline-block">{actor.isSuperAdmin ? "Super" : "Admin"}</span>
          </Link>
          <div className="flex min-w-0 items-center gap-1 text-sm">
            <span className="hidden truncate text-muted sm:inline">{email}</span>
            <Link href="/dashboard" className="press inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-2.5 font-semibold text-ink/65 transition-colors hover:bg-bg hover:text-ink">
              My shop
            </Link>
            <form action={doSignOut}>
              <button type="submit" className="press inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-2.5 font-semibold text-ink/65 transition-colors hover:bg-bg hover:text-ink">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 pt-4">
        <AdminNav items={items} />
      </div>
      <main className="rise mx-auto max-w-5xl px-4 py-5">{children}</main>
    </div>
  );
}
