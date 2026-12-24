"use client";

import { useRef, useState } from "react";
import { cldSrcSetW, cldUrl } from "@/lib/cld-url";
import { fill } from "@/lib/i18n/fill";
import { GALLERY_SIZES, GALLERY_WIDTHS } from "./gallery-sizes";

/**
 * Swipeable photos (CSS scroll-snap: native, smooth on low-end phones) with
 * thumbnails, plus a counter and dots over the photo on phones. Only the first photo loads eagerly.
 */
/** `photoLabel`: template like "Photo {n} of {total}". */
export function Gallery({ images, alt, photoLabel }: { images: string[]; alt: string; photoLabel: string }) {
  const label = (n: number) => fill(photoLabel, { n, total: images.length });
  const track = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const many = images.length > 1;

  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div>
      <div className="relative">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
            if (i !== cur) setCur(i); // only when the photo actually changes
          }}
          className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[1.75rem] bg-white ring-1 ring-ink/5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((id, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
            <img
              key={id}
              src={cldUrl(id, { w: 720, h: 720, eco: true })}
              srcSet={cldSrcSetW(id, GALLERY_WIDTHS, 1, true)}
              sizes={GALLERY_SIZES}
              alt={many ? `${alt} · ${label(i + 1)}` : alt}
              width={720}
              height={720}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              decoding="async"
              className="size-full shrink-0 snap-center object-cover"
            />
          ))}
        </div>
        {many && (
          <>
            {/* counter + dots over the photo (phones) */}
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-semibold text-white md:hidden" aria-hidden>
              {cur + 1}/{images.length}
            </span>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
              {images.map((id, i) => (
                <span key={id} className={`h-1.5 rounded-full bg-white shadow-[0_0_0_1px_rgb(15_23_42/0.15)] transition-[width,opacity] duration-300 ${i === cur ? "w-5" : "w-1.5 opacity-60"}`} />
              ))}
            </div>
          </>
        )}
      </div>
      {many && (
        <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {images.map((id, i) => (
            <button
              key={id}
              type="button"
              aria-current={i === cur ? "true" : undefined}
              onClick={() => go(i)}
              aria-label={label(i + 1)}
              className={`press size-16 shrink-0 overflow-hidden rounded-2xl ring-2 transition-[box-shadow,opacity] ${i === cur ? "ring-ink" : "ring-transparent opacity-60 hover:opacity-100"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing */}
              <img src={cldUrl(id, { w: 128, h: 128 })} alt="" width={64} height={64} loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
