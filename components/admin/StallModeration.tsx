"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteStallAction, suspendStallAction, unsuspendStallAction } from "@/app/[lang]/admin/actions";
import { Alert, btnDanger, btnSecondary, inputCls, Spinner } from "@/components/dash/ui";
import { adminErr } from "./errors";

/** Suspend (with reason) / unsuspend; super admins also get permanent delete (type the link to confirm). */
export function StallModeration({ id, slug, suspended, canDelete }: { id: string; slug: string; suspended: boolean; canDelete: boolean }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [confirmSlug, setConfirmSlug] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg({ tone: "ok", text: done });
        setReason("");
        if (after) after();
        else router.refresh();
      } else setMsg({ tone: "error", text: adminErr(r.error ?? "generic") });
    });

  return (
    <div className="space-y-5">
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      {suspended ? (
        <button type="button" data-testid="unsuspend" className={btnSecondary} disabled={pending} onClick={() => run(() => unsuspendStallAction(id), "Unsuspended.")}>
          {pending ? <Spinner /> : null} Unsuspend shop
        </button>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirm("Suspend this shop? Buyers will see it as closed.")) run(() => suspendStallAction(id, reason), "Suspended. The public page is now closed.");
          }}
        >
          <label htmlFor="suspend-reason" className="block text-sm font-semibold">
            Suspend with reason (kept in the audit log)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="suspend-reason" className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. Selling prohibited items" />
            <button type="submit" data-testid="suspend" className={`${btnDanger} shrink-0 bg-white`} disabled={pending || reason.trim().length < 3}>
              Suspend
            </button>
          </div>
        </form>
      )}

      {canDelete && (
        <details className="rounded-2xl bg-chili/5 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-chili">Delete permanently (super admin)</summary>
          <form
            className="mt-3 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => deleteStallAction(id, confirmSlug), "Deleted.", () => router.push("/admin/stalls"));
            }}
          >
            <p className="text-sm text-muted">
              Deletes the shop, its items, click stats and photos. Payments and the audit log are kept. Type <strong>{slug}</strong> to confirm.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input aria-label="Type the shop link to confirm" className={inputCls} value={confirmSlug} onChange={(e) => setConfirmSlug(e.target.value)} autoCapitalize="none" spellCheck={false} />
              <button type="submit" data-testid="delete" className={`${btnDanger} shrink-0 bg-white`} disabled={pending || confirmSlug !== slug}>
                Delete forever
              </button>
            </div>
          </form>
        </details>
      )}
    </div>
  );
}
