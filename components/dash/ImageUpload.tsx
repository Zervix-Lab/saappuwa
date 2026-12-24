"use client";

import { useRef, useState } from "react";
import { discardUploadsAction } from "@/app/[lang]/dashboard/actions";
import type { Dict } from "@/lib/i18n";
import { fill } from "@/lib/i18n/fill";
import { cldUrl } from "@/lib/cld-url";
import { Spinner } from "./ui";
import { uploadImage, UploadError, type UploadKind } from "./upload";

type T = Dict["dash"]["upload"];

export function errorText(t: T, e: unknown) {
  if (e instanceof UploadError && e.code === "not_configured") return t.notConfigured;
  if (e instanceof UploadError && e.code === "too_big") return t.tooBig;
  return t.failed;
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/**
 * One image (logo / cover). `initial` is the saved value; uploads that get
 * replaced or removed before saving are cleaned up on Cloudinary.
 */
export function SingleImageUpload({
  kind,
  value,
  initial,
  onChange,
  t,
  label,
  shape = "square",
}: {
  kind: Extract<UploadKind, "logo" | "cover">;
  value: string | null;
  initial?: string | null;
  onChange: (id: string | null) => void;
  t: T;
  label: string;
  shape?: "square" | "wide";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const discardIfFresh = (id: string | null) => {
    if (id && id !== initial) void discardUploadsAction([id]);
  };

  async function pick(file: File | undefined) {
    if (!file) return;
    setErr(null);
    setPct(0);
    try {
      const id = await uploadImage(file, kind, setPct);
      discardIfFresh(value);
      onChange(id);
    } catch (e) {
      setErr(errorText(t, e));
    } finally {
      setPct(null);
      if (input.current) input.current.value = "";
    }
  }

  const box = shape === "wide" ? "aspect-[3/1] w-full max-w-xl" : "size-28";
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={pct !== null}
          aria-label={value ? `${label}: ${t.change}` : `${label}: ${t.add}`}
          className={`${box} relative grid shrink-0 place-items-center overflow-hidden rounded-3xl border-2 border-dashed border-ink/15 bg-bg text-ink/50 hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
            <img
              src={cldUrl(value, shape === "wide" ? { w: 600, h: 200 } : { w: 224, h: 224 })}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs font-semibold leading-tight">
              <PlusIcon />
              {t.add}
            </span>
          )}
          {pct !== null && (
            <span className="absolute inset-0 grid place-items-center bg-white/80 text-xs font-semibold text-ink">
              <span className="flex flex-col items-center gap-1">
                <Spinner />
                {fill(t.uploading, { pct })}
              </span>
            </span>
          )}
        </button>
        {value && pct === null && (
          <div className="flex gap-2">
            <button type="button" onClick={() => input.current?.click()} className="rounded-full px-3 py-2 text-sm font-semibold ring-1 ring-ink/12 hover:bg-bg">
              {t.change}
            </button>
            <button
              type="button"
              onClick={() => {
                discardIfFresh(value);
                onChange(null);
              }}
              className="rounded-full px-3 py-2 text-sm font-semibold text-chili ring-1 ring-chili/25 hover:bg-chili/5"
            >
              {t.remove}
            </button>
          </div>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      {err && (
        <p role="alert" className="mt-2 text-sm font-medium text-chili">
          {err}
        </p>
      )}
    </div>
  );
}

/** Up to `max` item photos. First one is the cover; "Make cover" moves one to the front. */
export function MultiImageUpload({
  value,
  initial,
  onChange,
  t,
  max,
}: {
  value: string[];
  initial: string[];
  onChange: (ids: string[]) => void;
  t: T;
  max: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const latest = useRef(value);
  latest.current = value;

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setErr(null);
    const room = max - latest.current.length - progress.length;
    const batch = Array.from(files).slice(0, Math.max(0, room));
    setProgress(batch.map(() => 0));
    // Sequential: gentler on slow mobile connections than parallel uploads.
    for (let i = 0; i < batch.length; i++) {
      try {
        const id = await uploadImage(batch[i], "item", (p) => setProgress((cur) => cur.map((v, j) => (j === i ? p : v))));
        latest.current = [...latest.current, id];
        onChange(latest.current);
      } catch (e) {
        setErr(errorText(t, e));
      }
    }
    setProgress([]);
    if (input.current) input.current.value = "";
  }

  const remove = (id: string) => {
    if (!initial.includes(id)) void discardUploadsAction([id]);
    onChange(value.filter((v) => v !== id));
  };
  const makeCover = (id: string) => onChange([id, ...value.filter((v) => v !== id)]);
  const uploading = progress.length > 0;

  return (
    <div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {value.map((id, i) => (
          <li key={id} className="relative aspect-square overflow-hidden rounded-2xl bg-bg ring-1 ring-ink/10">
            {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing */}
            <img src={cldUrl(id, { w: 200, h: 200 })} alt="" className="size-full object-cover" />
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">{t.cover}</span>}
            <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
              {i > 0 ? (
                <button type="button" onClick={() => makeCover(id)} className="rounded-full bg-white/90 px-2.5 py-1.5 text-xs font-semibold shadow-sm">
                  {t.makeCover}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => remove(id)}
                aria-label={t.remove}
                className="grid size-7 place-items-center rounded-full bg-white/90 text-chili shadow-sm"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          </li>
        ))}
        {progress.map((p, i) => (
          <li key={`up-${i}`} className="grid aspect-square place-items-center rounded-2xl bg-bg text-xs font-semibold text-ink/70 ring-1 ring-ink/10">
            <span className="flex flex-col items-center gap-1">
              <Spinner />
              {p}%
            </span>
          </li>
        ))}
        {value.length + progress.length < max && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={uploading}
              className="grid aspect-square w-full place-items-center rounded-2xl border-2 border-dashed border-ink/15 bg-bg text-ink/50 hover:border-turmeric hover:text-ink disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60"
            >
              <span className="flex flex-col items-center gap-1 text-xs font-semibold">
                <PlusIcon />
                {t.add}
              </span>
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void pick(e.target.files)} />
      {err && (
        <p role="alert" className="mt-2 text-sm font-medium text-chili">
          {err}
        </p>
      )}
    </div>
  );
}
