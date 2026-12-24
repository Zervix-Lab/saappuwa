import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, H2, KV, PAY_TONE, Pill } from "@/components/admin/bits";
import { StallModeration } from "@/components/admin/StallModeration";
import { cardCls, StatusBadge } from "@/components/dash/ui";
import { ArrowLeft } from "@/components/ui/Icons";
import { requireAdmin } from "@/lib/auth-guards";
import { formatDate } from "@/lib/dates";
import { getDict } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatLkMobile } from "@/lib/phone";
import { getStallDetail } from "@/lib/services/admin";
import { formatRs } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Shop" };
const EN = getDict("en").dash;

export default async function AdminStallDetail({ params }: PageProps<"/[lang]/admin/stalls/[id]">) {
  const actor = await requireAdmin();
  const s = await getStallDetail((await params).id);
  if (!s) notFound();

  return (
    <div className="space-y-4">
      <Link href="/admin/stalls" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft /> Shops
      </Link>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ink p-5 text-white shadow-[0_28px_60px_-30px_rgb(11_13_18/0.85)] sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar text={s.name} size="lg" tone="bg-turmeric text-ink" />
          <div className="min-w-0">
            <h1 className="truncate text-[1.6rem] font-extrabold leading-tight tracking-[-0.03em]">{s.name}</h1>
            <a href={`/${s.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-white/75 underline underline-offset-4 hover:text-white">
              saappuwa.com/{s.slug} ↗
            </a>
          </div>
        </div>
        <span data-testid="stall-status" className="inline-flex rounded-full bg-white p-0.5">
          <StatusBadge status={s.status} label={EN.status[s.status as keyof typeof EN.status] ?? s.status} />
        </span>
      </section>

      {s.status === "suspended" && s.suspendedReason && (
        <p role="note" className="rounded-2xl bg-chili/10 px-4 py-3 text-sm font-medium text-chili">
          Suspended: {s.suspendedReason}
        </p>
      )}

      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className={`${cardCls} space-y-3`}>
          <H2>Shop</H2>
          <KV
            rows={[
              ["Owner", s.owner ? `${s.owner.name} · ${s.owner.email}` : "—"],
              ["WhatsApp", s.whatsapp ? formatLkMobile(s.whatsapp) : "—"],
              ["Category · city", `${EN.categories[s.category as keyof typeof EN.categories] ?? s.category} · ${s.city}`],
              ["Plan", s.plan ?? "—"],
              ["Live until", s.expiresAt ? formatDate(s.expiresAt, "en") : "—"],
              ["Items", s.items],
              ["Clicks (30 days)", s.clicks30],
              ["Created", s.createdAt ? formatDate(s.createdAt, "en") : "—"],
            ]}
          />
          {s.bio && <p className="whitespace-pre-line rounded-2xl bg-bg p-3 text-sm">{s.bio}</p>}
        </section>

        <section className={`${cardCls} space-y-3`}>
          <H2>Moderation</H2>
          <StallModeration id={s.id} slug={s.slug} suspended={s.status === "suspended"} canDelete={can.hardDelete(actor)} />
        </section>
      </div>

      <section className={cardCls}>
        <H2>Payments</H2>
        {s.payments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">None yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {s.payments.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/payments/${p.id}`} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-ink">
                  <span className="min-w-0">
                    <span className="block font-bold">Rs. {formatRs(p.amountLKR)}</span>
                    <span className="block truncate text-xs text-muted">
                      {formatDate(p.createdAt, "en")}
                      {p.reference ? ` · ${p.reference}` : ""}
                    </span>
                  </span>
                  <Pill tone={PAY_TONE[p.status]}>{p.status}</Pill>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {s.log.length > 0 && (
        <section className={cardCls}>
          <H2>Moderation history</H2>
          <ul className="mt-2 space-y-1.5 text-sm">
            {s.log.map((l) => (
              <li key={l.id} className="rounded-xl bg-bg px-3 py-2">
                <span className="font-semibold">{l.action}</span> · {formatDate(l.createdAt, "en", true)}
                {typeof l.meta?.reason === "string" ? ` · ${l.meta.reason}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
