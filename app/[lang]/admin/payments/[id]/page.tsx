import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KV, PAY_TONE, Pill } from "@/components/admin/bits";
import { ReviewPanel } from "@/components/admin/ReviewPanel";
import { cardCls, StatusBadge } from "@/components/dash/ui";
import { ArrowLeft } from "@/components/ui/Icons";
import { requireAdmin } from "@/lib/auth-guards";
import { GO_LIVE_HOURS } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { getDict } from "@/lib/i18n";
import { getPaymentDetail } from "@/lib/services/admin";
import { formatLkMobile } from "@/lib/phone";
import { formatRs } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Payment" };

const STATUS_LABEL = getDict("en").dash.status;
const METHOD = { online_transfer: "Online transfer", bank_deposit: "Bank deposit" } as const;

export default async function AdminPaymentDetail({ params }: PageProps<"/[lang]/admin/payments/[id]">) {
  await requireAdmin();
  const p = await getPaymentDetail((await params).id);
  if (!p) notFound();
  const slip = `/api/admin/slip/${p.id}`;
  const waited = Math.floor((Date.now() - new Date(p.createdAt).getTime()) / 36e5);
  const overdue = p.status === "pending" && waited >= GO_LIVE_HOURS;

  return (
    <div className="space-y-4">
      <Link href="/admin/payments" className="-my-2 inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft /> Payments
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em]">Rs. {formatRs(p.amountLKR)}</h1>
          <p className="mt-1.5 text-[15px] text-muted">
            {p.stall ? p.stall.name : "(deleted shop)"} · {p.plan ? p.plan.name : "(deleted plan)"}
            {p.method && <> · {METHOD[p.method]}</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {p.status === "pending" && (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${overdue ? "bg-chili/10 text-chili" : "bg-bg text-ink/70"}`}>
              {overdue ? `⏰ Waiting ${waited}h` : waited < 1 ? "just now" : `${waited}h ago`}
            </span>
          )}
          <span data-testid="pay-status">
            <Pill tone={PAY_TONE[p.status]}>{p.status}</Pill>
          </span>
        </div>
      </div>

      {p.sameRef.length > 0 && (
        <section data-testid="dup-warning" role="alert" className={`${cardCls} bg-chili/5 !ring-chili/30`}>
          <p className="font-bold text-chili">⚠ Duplicate reference: {p.reference}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {p.sameRef.map((d) => (
              <li key={d.id}>
                <Link href={`/admin/payments/${d.id}`} className="-my-2 inline-block py-2 underline underline-offset-2">
                  Rs. {formatRs(d.amountLKR)} · {d.status} · {formatDate(d.createdAt, "en")}
                </Link>{" "}
                {d.sameShop ? "(same shop: likely a resubmission)" : <strong className="text-chili">(different shop)</strong>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {p.priceChanged && p.plan && (
        <p role="alert" className="rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium">
          The plan price is now Rs. {formatRs(p.plan.priceLKR)}; this payment was submitted at Rs. {formatRs(p.amountLKR)}.
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className={`${cardCls} space-y-3 lg:sticky lg:top-20`}>
          <h2 className="font-extrabold tracking-[-0.02em]">Slip</h2>
          {/* Fresh 5-minute signed URL on every request (see /api/admin/slip). */}
          <a href={slip} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-2xl bg-bg ring-1 ring-ink/5">
            {/* eslint-disable-next-line @next/next/no-img-element -- private asset via signed redirect */}
            <img src={slip} alt="Payment slip (opens full size)" className="max-h-[520px] w-full object-contain" referrerPolicy="no-referrer" />
          </a>
          <a href={slip} target="_blank" rel="noopener noreferrer" data-testid="slip-link" className="-my-2 inline-block py-2 text-sm font-semibold underline underline-offset-4">
            Open slip in a new tab (PDF slips open here)
          </a>
        </section>

        <div className="space-y-4">
          {/* decide first: this is what the admin came for */}
          <section className={`${cardCls} space-y-4 ${p.status === "pending" ? "!ring-2 !ring-turmeric" : ""}`}>
            {p.status === "pending" ? (
              <>
                <h2 className="font-extrabold tracking-[-0.02em]">Check and decide</h2>
                <div className="rounded-2xl bg-bg px-4 py-3 text-sm text-ink/80">
                  <p className="font-semibold text-ink">On the slip, look for:</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">
                    <li>
                      The amount: <strong>Rs. {formatRs(p.amountLKR)}</strong>
                    </li>
                    <li>
                      The name: <strong>{p.senderName || "—"}</strong>
                    </li>
                    <li>
                      Our bank account{p.reference ? <> and the reference <strong>{p.reference}</strong></> : null}
                    </li>
                  </ul>
                </div>
                {p.newExpiry && (
                  <p className="rounded-2xl bg-wa/10 px-4 py-3 text-sm">
                    Approving makes the shop live until <strong data-testid="new-expiry">{formatDate(p.newExpiry, "en")}</strong>.
                  </p>
                )}
                <ReviewPanel id={p.id} approveLabel={`Approve Rs. ${formatRs(p.amountLKR)}`} />
              </>
            ) : (
              <div data-testid="reviewed" className="rounded-2xl bg-bg px-4 py-3 text-sm">
                <p>
                  <strong className="capitalize">{p.status}</strong> by {p.reviewer ?? "—"} {p.reviewedAt ? `on ${formatDate(p.reviewedAt, "en", true)}` : ""}
                </p>
                {p.rejectReason && <p className="mt-1">Reason: {p.rejectReason}</p>}
              </div>
            )}
          </section>

          <section className={`${cardCls} space-y-3`}>
            <h2 className="font-extrabold tracking-[-0.02em]">Payment</h2>
            <KV
              rows={[
                ["Plan", p.plan ? `${p.plan.name} (${p.plan.durationDays} days, Rs. ${formatRs(p.plan.priceLKR)})` : "(deleted plan)"],
                ["Paid by", p.method ? METHOD[p.method] : "—"],
                ["Reference", p.reference ?? "—"],
                ["Sender", p.senderName || "—"],
                ["Paid on", p.paidAt ? formatDate(p.paidAt, "en") : "—"],
                ["Submitted", formatDate(p.createdAt, "en", true)],
              ]}
            />
          </section>

          <section className={`${cardCls} space-y-3`}>
            <h2 className="font-extrabold tracking-[-0.02em]">Shop and seller</h2>
            <KV
              rows={[
                ["Shop", p.stall ? <Link key="s" href={`/admin/stalls/${p.stall.id}`} className="-my-2 inline-block py-2 underline underline-offset-2">{p.stall.name} (/{p.stall.slug})</Link> : "(deleted)"],
                ["Shop status", p.stall ? <StatusBadge key="st" status={p.stall.status} label={STATUS_LABEL[p.stall.status as keyof typeof STATUS_LABEL] ?? p.stall.status} /> : "—"],
                ["Current expiry", p.stall?.expiresAt ? formatDate(p.stall.expiresAt, "en") : "—"],
                ["Seller", p.seller ? `${p.seller.name} · ${p.seller.email}` : "—"],
                ["WhatsApp", p.stall?.whatsapp ? <a key="w" href={`https://wa.me/${p.stall.whatsapp.slice(1)}`} target="_blank" rel="noopener noreferrer" className="-my-2 inline-block py-2 underline underline-offset-2">{formatLkMobile(p.stall.whatsapp)}</a> : "—"],
              ]}
            />
          </section>
        </div>
      </div>

      {p.history.length > 0 && (
        <section className={cardCls}>
          <h2 className="font-extrabold tracking-[-0.02em]">Other payments from this shop</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {p.history.map((h) => (
              <li key={h.id}>
                <Link href={`/admin/payments/${h.id}`} className="-my-2 inline-block py-2 underline underline-offset-2">
                  Rs. {formatRs(h.amountLKR)} · {h.status} · {formatDate(h.createdAt, "en")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
