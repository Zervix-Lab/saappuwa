"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { PillLink } from "@/components/ui/PillLink";
import { ArrowRight, Check } from "@/components/ui/Icons";
import type { Dict } from "@/lib/i18n/en";
import { Reveal } from "./Reveal";

const SLUGS = ["kamala-cakes", "nimal-batiks", "thrift-by-sachi"] as const;
const TYPE_MS = 75;
const DELETE_MS = 32;
const HOLD_MS = 1500;

const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 30);

/** True while at least `amount` of the element is on screen (one IntersectionObserver). */
function useInView(ref: RefObject<Element | null>, amount: number) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: amount });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, amount]);
  return inView;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    try {
      const mq = matchMedia("(prefers-reduced-motion: reduce)");
      setReduced(mq.matches);
      const on = () => setReduced(mq.matches);
      mq.addEventListener("change", on);
      return () => mq.removeEventListener("change", on);
    } catch {
      /* matchMedia unavailable: keep motion */
    }
  }, []);
  return reduced;
}

/** Typewriter that only ticks while on screen (timeouts, never rAF + state). */
function useTypewriter(active: boolean, reduced: boolean) {
  const [text, setText] = useState<string>(SLUGS[0]);
  const [index, setIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!active) return;
    const word = SLUGS[index];
    if (reduced) {
      const t = window.setTimeout(() => {
        const next = (index + 1) % SLUGS.length;
        setIndex(next);
        setText(SLUGS[next]);
      }, 2600);
      return () => window.clearTimeout(t);
    }
    let t: number;
    if (!deleting) {
      t =
        text.length < word.length
          ? window.setTimeout(() => setText(word.slice(0, text.length + 1)), TYPE_MS)
          : window.setTimeout(() => setDeleting(true), HOLD_MS);
    } else if (text.length > 0) {
      t = window.setTimeout(() => setText(text.slice(0, -1)), DELETE_MS);
    } else {
      t = window.setTimeout(() => {
        setDeleting(false);
        setIndex((index + 1) % SLUGS.length);
      }, 250);
    }
    return () => window.clearTimeout(t);
  }, [active, reduced, text, index, deleting]);

  return { text, complete: text === SLUGS[index] };
}

export function LinkDemo({ t, registerHref }: { t: Dict["link"]; registerHref: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, 0.4);
  const reduced = useReducedMotion();
  const [own, setOwn] = useState<string | null>(null); // null → demo mode
  const { text, complete } = useTypewriter(inView && own === null, reduced);
  const showOk = own === null ? complete : own.length >= 3;

  return (
    <section className="cv-auto bg-bg px-5 py-24 [--cv-h:720px] md:py-32">
      {/* data-paused stops the caret blink while off-screen (see globals.css) */}
      <div ref={ref} data-paused={inView ? undefined : ""} className="mx-auto max-w-3xl text-center">
        <Reveal>
          <p className="text-sm font-semibold text-muted">{t.eyebrow}</p>
          <h2 className="mt-2 text-[clamp(1.9rem,6.5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
            {t.h2}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[clamp(1rem,2.4vw,1.1rem)] leading-relaxed text-muted">
            {t.body}
          </p>
        </Reveal>

        <Reveal
          delay={0.1}
          className="mx-auto mt-10 max-w-xl rounded-[2rem] bg-white p-3 shadow-[0_30px_60px_-30px_rgb(15_23_42/0.35)] ring-1 ring-ink/5 sm:p-4"
        >
          <label className="relative flex h-16 cursor-text items-center rounded-[1.4rem] bg-bg px-5 text-left text-[clamp(1.05rem,4.4vw,1.5rem)] font-bold tracking-[-0.02em] focus-within:ring-2 focus-within:ring-ink/20 sm:h-[72px] sm:px-6">
            <span className="shrink-0 text-muted">saappuwa.com/</span>
            {own === null && (
              <span className="flex min-w-0 items-center" aria-hidden>
                <span className="truncate">{text}</span>
                <span className="animate-caret ml-0.5 inline-block h-[1.1em] w-[2px] rounded-full bg-ink" />
              </span>
            )}
            {/* In demo mode a transparent input covers the field: a tap focuses it natively. */}
            <input
              value={own ?? ""}
              onFocus={() => own === null && setOwn("")}
              onChange={(ev) => setOwn(slugify(ev.target.value))}
              onBlur={() => own === "" && setOwn(null)}
              placeholder="your-shop"
              aria-label={t.inputLabel}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/25 ${own === null ? "absolute inset-0 opacity-0" : ""}`}
            />
          </label>
          <div className="flex flex-col items-center justify-between gap-3 px-2 pb-1 pt-4 sm:flex-row">
            <p
              aria-live={own === null ? "off" : "polite"}
              className={`flex items-center gap-2 text-sm font-semibold text-muted transition-[opacity,translate] duration-250 ${
                showOk ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
              }`}
            >
              <span className="grid size-5 place-items-center rounded-full bg-wa text-ink" aria-hidden>
                <Check className="size-3" />
              </span>
              {own === null ? t.ready : t.looksGreat.replace("{link}", `saappuwa.com/${own}`)}
            </p>
            <PillLink href={own && own.length >= 3 ? `${registerHref}?shop=${encodeURIComponent(own)}` : registerHref} size="md">
              {t.claim} <ArrowRight className="size-4" />
            </PillLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
