"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { saveBankAction } from "@/app/[lang]/admin/actions";
import { Alert, btnPrimary, cardCls, Field, inputCls, Spinner } from "@/components/dash/ui";
import { adminErr } from "./errors";

type Bank = { bankName: string; branch: string; accountName: string; accountNumber: string };

/** Super admin: the account sellers transfer to. Every change is audited (old + new values). */
export function BankForm({ initial }: { initial: Bank | null }) {
  const router = useRouter();
  const [v, setV] = useState<Bank>(initial ?? { bankName: "", branch: "", accountName: "", accountNumber: "" });
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof Bank, val: string) => setV((c) => ({ ...c, [k]: val }));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!confirm("Sellers will see these details immediately. Save?")) return;
    start(async () => {
      const r = await saveBankAction(v);
      if (r.ok) {
        setMsg({ tone: "ok", text: "Saved. The payment page now shows these details." });
        router.refresh();
      } else setMsg({ tone: "error", text: r.error === "invalid" ? "Check the fields: account number must be digits (spaces/dashes allowed)." : adminErr(r.error) });
    });
  }

  const rows: [string, string][] = [
    ["Bank", v.bankName],
    ["Branch", v.branch],
    ["Account name", v.accountName],
  ];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form onSubmit={submit} className={`${cardCls} space-y-4`}>
        <Field id="bank-name" label="Bank">
          <input id="bank-name" className={inputCls} value={v.bankName} onChange={(e) => set("bankName", e.target.value)} maxLength={60} required />
        </Field>
        <Field id="bank-branch" label="Branch">
          <input id="bank-branch" className={inputCls} value={v.branch} onChange={(e) => set("branch", e.target.value)} maxLength={60} />
        </Field>
        <Field id="bank-acname" label="Account name">
          <input id="bank-acname" className={inputCls} value={v.accountName} onChange={(e) => set("accountName", e.target.value)} maxLength={80} required />
        </Field>
        <Field id="bank-acno" label="Account number">
          <input id="bank-acno" className={inputCls} value={v.accountNumber} onChange={(e) => set("accountNumber", e.target.value)} inputMode="numeric" maxLength={30} required />
        </Field>
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <button type="submit" className={btnPrimary} disabled={pending}>
          {pending ? <Spinner /> : null} Save bank details
        </button>
      </form>

      {/* what the seller sees on the pay page, updated as you type */}
      <aside aria-label="Preview" className="lg:sticky lg:top-20">
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
          <span className="size-2 rounded-full bg-wa" aria-hidden /> What sellers see
        </p>
        <div className="rounded-3xl bg-ink p-5 text-white shadow-[0_28px_60px_-30px_rgb(11_13_18/0.85)]">
          <dl className="space-y-3">
            {rows.map(([k, val]) => (
              <div key={k}>
                <dt className="text-xs font-medium text-white/55">{k}</dt>
                <dd className="break-words font-bold">{val || <span className="font-normal text-white/35">—</span>}</dd>
              </div>
            ))}
            <div className="border-t border-white/10 pt-3">
              <dt className="text-xs font-medium text-white/55">Account number</dt>
              <dd className="break-all text-xl font-extrabold tracking-wide tabular-nums">{v.accountNumber || <span className="font-normal text-white/35">—</span>}</dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
