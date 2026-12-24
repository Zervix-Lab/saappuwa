"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { discardUploadsAction, submitPaymentAction } from "@/app/[lang]/dashboard/actions";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/constants";
import type { Dict } from "@/lib/i18n";
import { localePath, type Locale } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/fill";
import { errorText } from "./ImageUpload";
import { errText } from "./errors";
import { Alert, btnPrimary, Field, inputCls, Spinner } from "./ui";
import { uploadImage } from "./upload";

type T = Dict["dash"];

/**
 * Step 2 of paying: how they paid (online transfer / bank deposit), slip (private
 * Cloudinary upload, straight from the phone), sender name, bank reference, date. The amount is NOT sent: the server takes
 * it from the plan.
 */
export function PaymentForm({ t, lang, planId, today, oldest, after }: { t: T; lang: Locale; planId: string; today: string; oldest: string; after?: string }) {
  const p = t.pay;
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [slip, setSlip] = useState<{ id: string; name: string; preview: string | null } | null>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("online_transfer");
  const [reference, setReference] = useState("");
  const [sender, setSender] = useState("");
  const [paidAt, setPaidAt] = useState(today);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [pending, start] = useTransition();

  // Free the local preview when it's replaced/unmounted.
  useEffect(() => () => void (slip?.preview && URL.revokeObjectURL(slip.preview)), [slip]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPct(0);
    try {
      const id = await uploadImage(file, "slip", setPct);
      if (slip) void discardUploadsAction([slip.id]); // replaced before submitting
      setSlip({ id, name: file.name, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null });
    } catch (e) {
      setError({ text: errorText(t.upload, e), field: "slip" });
    } finally {
      setPct(null);
      if (input.current) input.current.value = "";
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!slip) return setError({ text: p.slipMissing, field: "slip" });
    start(async () => {
      const r = await submitPaymentAction({ planId, slipPublicId: slip.id, method, reference, senderName: sender, paidAt });
      if (r.ok) {
        router.push(`${after ?? localePath(lang, "/dashboard/billing")}?submitted=1`);
        router.refresh();
        return;
      }
      const field = r.error === "date_invalid" ? "paidAt" : r.error.startsWith("reference") ? "reference" : r.field;
      setError({ text: errText(t.errors, r.error), field });
    });
  }

  const err = (f: string) => (error?.field === f ? error.text : null);

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <fieldset className="space-y-2">
        <legend className="text-[15px] font-semibold">{p.methodLabel}</legend>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.map((m) => (
            <label key={m} className="cursor-pointer">
              <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="peer sr-only" />
              <span className="block rounded-2xl bg-white p-3 ring-1 ring-ink/12 transition-shadow peer-checked:bg-turmeric/10 peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-4 peer-focus-visible:ring-turmeric/60">
                <span className="block text-[15px] font-bold">{p.methods[m]}</span>
                <span className="mt-0.5 block text-xs text-muted">{p.methodHints[m]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <p className="text-[15px] font-semibold">{p.slipLabel}</p>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-dashed border-ink/15 bg-bg p-3">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-2xl">
            {pct !== null ? (
              <Spinner className="size-5" />
            ) : slip?.preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- local preview of the user's own file
              <img src={slip.preview} alt="" className="size-full object-cover" />
            ) : (
              <span aria-hidden>{slip ? "📄" : "🧾"}</span>
            )}
          </div>
          <div className="min-w-[8rem] flex-1">
            {pct !== null ? (
              <p className="text-sm font-semibold">{fill(t.upload.uploading, { pct })}</p>
            ) : slip ? (
              <>
                <p data-testid="slip-done" className="text-sm font-semibold text-wa-dark">
                  ✓ {p.slipDone}
                </p>
                <p className="truncate text-xs text-muted">{slip.name}</p>
              </>
            ) : (
              <p className="whitespace-nowrap text-sm font-semibold text-ink/60">JPG · PNG · PDF</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={pct !== null || pending}
            className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-ink/12 hover:bg-white/70 disabled:opacity-50"
          >
            {slip ? p.slipChange : p.slipAdd}
          </button>
        </div>
        <p className="text-sm text-muted">{p.slipHint}</p>
        <input ref={input} type="file" accept="image/*,application/pdf" hidden onChange={(e) => void pick(e.target.files?.[0])} />
        {err("slip") && (
          <p role="alert" className="text-sm font-medium text-chili">
            {err("slip")}
          </p>
        )}
      </div>

      <Field id="pay-ref" label={p.refLabel} hint={p.refHint} error={err("reference")}>
        <input
          id="pay-ref"
          className={inputCls}
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          maxLength={40}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={!!err("reference")}
        />
      </Field>

      <Field id="pay-sender" label={p.senderLabel} error={err("senderName")}>
        <input id="pay-sender" className={inputCls} value={sender} onChange={(e) => setSender(e.target.value)} maxLength={80} autoComplete="name" aria-invalid={!!err("senderName")} />
      </Field>

      <Field id="pay-date" label={p.paidAtLabel} error={err("paidAt")}>
        <input id="pay-date" type="date" className={inputCls} value={paidAt} min={oldest} max={today} onChange={(e) => setPaidAt(e.target.value)} aria-invalid={!!err("paidAt")} />
      </Field>

      {error && !["slip", "reference", "senderName", "paidAt"].includes(error.field ?? "") && <Alert>{error.text}</Alert>}

      <p className="flex items-start gap-2 rounded-2xl bg-wa/10 px-4 py-3 text-sm font-medium text-wa-dark" data-testid="within24">
        <span aria-hidden>⏱</span> {p.within24}
      </p>

      <button type="submit" className={`${btnPrimary} w-full`} disabled={pending || pct !== null || sender.trim().length < 2}>
        {pending ? (
          <>
            <Spinner /> {p.submitting}
          </>
        ) : (
          p.submit
        )}
      </button>
    </form>
  );
}
