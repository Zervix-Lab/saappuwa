import type { Metadata } from "next";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/auth-guards";
import { connectDB } from "@/lib/db";
import { Payment } from "@/models/Payment";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | Saappuwa" }, robots: { index: false, follow: false } };

/**
 * Runs before anything streams: non-admins (and signed-out visitors) get a real
 * 404. Every page and action below re-checks its own permission too.
 */
export default async function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  const actor = await requireAdmin();
  await connectDB();
  const [session, pending] = await Promise.all([auth(), Payment.countDocuments({ status: "pending" })]);
  return (
    <AdminShell actor={actor} email={session?.user?.email ?? ""} pending={pending}>
      {children}
    </AdminShell>
  );
}
