import type { Metadata } from "next";
import { CopyButton } from "@/components/dash/CopyButton";
import { btnPrimary, btnSecondary, cardCls } from "@/components/dash/ui";
import { WhatsAppIcon, FacebookIcon } from "@/components/ui/Icons";
import { sellerPage } from "@/lib/dash";
import { fill, getDict } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { isLive } from "@/lib/services/public";
import { absoluteUrl, displayUrl } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/share">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.share.title };
}

/** Share kit: copy link, share to WhatsApp/Facebook, printable QR poster. Plain links, no extra JS. */
export default async function SharePage({ params }: PageProps<"/[lang]/dashboard/share">) {
  const { stall, t } = await sellerPage((await params).lang, "/dashboard/share");
  const s = t.share;
  const url = absoluteUrl(`/${stall.slug}`);
  const live = isLive(stall);
  const waText = fill(s.waText, { name: stall.name, url });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{s.title}</h1>
        <p className="mt-1 text-[15px] text-muted">{s.sub}</p>
      </div>
      {!live && <p className="rounded-2xl bg-turmeric/15 px-4 py-3 text-sm font-medium">{s.notLive}</p>}

      <section className={`${cardCls} space-y-4`}>
        <p className="text-sm font-semibold text-muted">{s.link}</p>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-bg px-4 py-3">
          <p data-testid="share-link" className="min-w-0 break-all text-lg font-bold">
            {displayUrl(`/${stall.slug}`)}
          </p>
          <CopyButton text={url} label={s.copy} done={s.copied} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" data-testid="share-wa" className={`${btnSecondary} w-full`}>
            <WhatsAppIcon className="size-5 text-wa-dark" /> {s.whatsapp}
          </a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" className={`${btnSecondary} w-full`}>
            <FacebookIcon className="size-5 text-[#1877F2]" /> {s.facebook}
          </a>
        </div>
      </section>

      <section className={`${cardCls} grid items-center gap-5 sm:grid-cols-[220px_1fr]`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- generated on our server (private, per seller) */}
        <img src="/api/share/qr" alt={s.qrAlt} width={216} height={270} loading="lazy" className="mx-auto w-[216px] rounded-2xl ring-1 ring-ink/10" />
        <div>
          <h2 className="text-lg font-bold">{s.qrTitle}</h2>
          <p className="mt-1 text-sm text-muted">{s.qrSub}</p>
          <a href="/api/share/qr?download=1" download data-testid="qr-download" className={`${btnPrimary} mt-4 w-full sm:w-auto`}>
            ⬇ {s.qrDownload}
          </a>
        </div>
      </section>
    </div>
  );
}
