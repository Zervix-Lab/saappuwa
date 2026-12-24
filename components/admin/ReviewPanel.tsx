"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { approvePaymentAction, rejectPaymentAction } from "@/app/[lang]/admin/actions";
import { Alert, btnDanger, btnPrimary, inputCls, Spinner } from "@/components/dash/ui";
import { adminErr } from "./errors";

/** Approve / reject a pending payment. The server re-checks permission and that it's still pending. */
export function ReviewPanel({ id, approveLabel }: { id: string; approveLabel: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "reject">("idle");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg({ tone: "ok", text: done });
        router.refresh();
      } else setMsg({ tone: "error", text: adminErr(r.error ?? "generic") });
    });

  return (
    <div className="space-y-3">
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      {mode === "idle" ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            data-testid="approve"
            className={`${btnPrimary} flex-1 bg-wa-dark sm:flex-none`}
            disabled={pending}
            onClick={() => confirm("Approve this payment and open/extend the shop?") && run(() => approvePaymentAction(id), "Approved. The shop is live.")}
          >
            {pending ? <Spinner /> : "✓"} {approveLabel}
          </button>
          <button type="button" data-testid="reject-open" className={`${btnDanger} flex-1 bg-white sm:flex-none`} disabled={pending} onClick={() => setMode("reject")}>
            Reject…
          </button>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => rejectPaymentAction(id, reason), "Rejected. The seller will see your reason.");
          }}
        >
          <label htmlFor="reject-reason" className="block text-sm font-semibold">
            Reason (the seller sees this)
          </label>
          <textarea
            id="reject-reason"
            className={`${inputCls} min-h-20`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={300}
            placeholder="e.g. The amount on the slip doesn't match the plan price."
            required
          />
          <div className="flex flex-wrap gap-3">
            <button type="submit" data-testid="reject" className={`${btnDanger} bg-white`} disabled={pending || reason.trim().length < 3}>
              {pending ? <Spinner /> : null} Reject payment
            </button>
            <button type="button" className="rounded-full px-4 text-sm font-semibold text-muted" onClick={() => setMode("idle")}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
