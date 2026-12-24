import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/bits";
import { BankForm } from "@/components/admin/BankForm";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { getBank } from "@/lib/services/billing";

export const metadata: Metadata = { title: "Bank details" };

export default async function AdminBank() {
  await requireSuperAdmin();
  const bank = await getBank();
  return (
    <div className="space-y-4">
      <AdminHeader title="Bank details" sub="Shown to sellers on the payment page. Every change is recorded in the audit log with the old and new values." />
      {!bank && <p className="rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium">Not set yet: sellers can&apos;t submit payments until you save these.</p>}
      <BankForm initial={bank} />
    </div>
  );
}
