import Link from "next/link";
import { localePath, type Dict, type Locale } from "@/lib/i18n";

/**
 * Bar above the seller's private preview of their own shop (shop + item pages).
 * Says what this is, whether the shop is live or still a draft, and offers the
 * next step: "Go live" for a draft, "Open public page" once it's live.
 */
export function PreviewBanner({ t, lang, live, slug, statusLabel }: { t: Dict["shop"]; lang: Locale; live: boolean; slug: string; statusLabel: string }) {
  return (
    <div role="note" className="bg-ink text-white sm:sticky sm:top-0 sm:z-50 sm:shadow-[0_14px_30px_-18px_rgb(11_13_18/0.8)]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-turmeric px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide text-ink">
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Preview
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold" data-testid="preview-status">
            <span className={`size-2 rounded-full ${live ? "bg-wa" : "bg-turmeric"}`} aria-hidden />
            {statusLabel}
          </span>
        </div>

        <p className="min-w-0 flex-1 basis-56 text-sm leading-snug">
          <span className="font-semibold">{t.preview}</span>{" "}
          <span className="text-white/65">{live ? t.previewLive : t.previewDraft}</span>
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {live ? (
            <a
              href={localePath(lang, `/${slug}`)}
              target="_blank"
              rel="noopener"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-bold text-ink sm:px-4 sm:text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
            >
              {t.openPublic}
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </a>
          ) : (
            <Link
              href={localePath(lang, "/dashboard/go-live")}
              data-testid="preview-golive"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-turmeric px-3 text-[13px] font-bold text-ink sm:px-4 sm:text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
            >
              {t.goLive}
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          )}
          <Link
            href={localePath(lang, "/dashboard")}
            className="inline-flex h-9 items-center rounded-full bg-white/10 px-3 text-[13px] font-semibold text-white hover:bg-white/15 sm:px-4 sm:text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
          >
            {t.backToDashboard}
          </Link>
        </div>
      </div>
    </div>
  );
}
