"use client";

import { useEffect, useRef, useState } from "react";
import { checkSlugAction } from "@/app/[lang]/dashboard/actions";
import type { Dict } from "@/lib/i18n";
import { errText } from "./errors";
import { inputCls, Spinner } from "./ui";

type Errors = Dict["dash"]["errors"];

export type SlugState = "idle" | "checking" | "ok" | "bad";

/**
 * "saappuwa.com/[your-shop]" input with a debounced live availability check
 * (server action, rate-limited). `current` = the seller's saved slug (always OK).
 */
export function SlugField({
  id,
  value,
  onChange,
  onState,
  current,
  t,
  errors,
  hint,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  onState?: (s: SlugState) => void;
  current?: string;
  t: { checking: string; available: string };
  errors: Errors;
  hint?: string;
}) {
  const [state, setState] = useState<SlugState>("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const seq = useRef(0);
  const report = useRef(onState);
  report.current = onState;

  useEffect(() => {
    const v = value.trim();
    const set = (s: SlugState, m: string | null) => {
      setState(s);
      setMsg(m);
      report.current?.(s);
    };
    if (!v) return set("idle", null);
    if (current && v === current) return set("ok", null);
    if (v.length < 3) return set("bad", errText(errors, "slug_invalid"));
    set("checking", null);
    const mine = ++seq.current;
    const timer = setTimeout(async () => {
      const r = await checkSlugAction(v).catch(() => ({ ok: false as const, error: "generic" as const }));
      if (mine !== seq.current) return; // a newer keystroke won
      if (r.ok) set("ok", null);
      else set("bad", errText(errors, r.error));
    }, 400);
    return () => clearTimeout(timer);
  }, [value, current, errors]);

  return (
    <div>
      <div className="flex items-stretch overflow-hidden rounded-2xl bg-white ring-1 ring-ink/12 focus-within:ring-2 focus-within:ring-turmeric">
        <span className="flex select-none items-center pl-4 text-[16px] text-muted">saappuwa.com/</span>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30))}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={state === "bad"}
          aria-describedby={`${id}-status`}
          className={`${inputCls} min-w-0 rounded-none pl-0.5 ring-0 focus:ring-0`}
        />
      </div>
      <p id={`${id}-status`} aria-live="polite" className="mt-1.5 flex min-h-5 items-center gap-1.5 text-sm">
        {state === "checking" && (
          <span className="flex items-center gap-1.5 text-muted">
            <Spinner className="size-3.5" />
            {t.checking}
          </span>
        )}
        {state === "ok" && value !== current && <span className="font-semibold text-wa-dark">✓ {t.available}</span>}
        {state === "bad" && <span className="font-medium text-chili">{msg}</span>}
        {(state === "idle" || (state === "ok" && value === current)) && hint && <span className="text-muted">{hint}</span>}
      </p>
    </div>
  );
}
