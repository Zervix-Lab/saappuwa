import type { ReactNode } from "react";

/** Shared dashboard styles (plain strings + tiny components, usable in server and client files). */

export const inputCls =
  "block w-full rounded-2xl bg-white px-4 py-3 text-[16px] text-ink ring-1 ring-ink/12 placeholder:text-ink/35 outline-none transition-shadow focus:ring-2 focus:ring-turmeric aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-chili/70 disabled:opacity-60";

export const btnPrimary =
  "press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-white shadow-[0_12px_28px_-14px_rgb(11_13_18/0.7)] transition-[transform,opacity,background-color] hover:-translate-y-0.5 hover:bg-ink-2 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60";

export const btnSecondary =
  "press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink ring-1 ring-ink/12 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:ring-ink/25 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60";

export const btnDanger =
  "press inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold text-chili ring-1 ring-chili/30 transition-colors hover:bg-chili/5 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-chili/30";

export const cardCls = "rise rounded-3xl bg-white p-5 ring-1 ring-ink/5 shadow-[0_18px_40px_-28px_rgb(15_23_42/0.42)] sm:p-6";

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[15px] font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-sm font-medium text-chili">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "ok" | "info"; children: ReactNode }) {
  const cls =
    tone === "error" ? "bg-chili/10 text-chili" : tone === "ok" ? "bg-leaf/12 text-wa-dark" : "bg-turmeric/15 text-ink";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`pop rounded-2xl px-4 py-3 text-sm font-medium ${cls}`}>
      {children}
    </p>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const STATUS_TONE: Record<string, string> = {
  draft: "bg-ink/6 text-ink/70",
  pending_payment: "bg-turmeric/20 text-ink",
  payment_submitted: "bg-turmeric/20 text-ink",
  active: "bg-wa/15 text-wa-dark",
  expired: "bg-chili/10 text-chili",
  suspended: "bg-chili/10 text-chili",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_TONE[status] ?? STATUS_TONE.draft}`}>
      <span className={`size-1.5 rounded-full ${status === "active" ? "bg-wa" : "bg-current opacity-60"}`} />
      {label}
    </span>
  );
}

/** Placeholder block for loading skeletons. */
export function Skel({ className = "" }: { className?: string }) {
  return <div className={`shine rounded-2xl ${className}`} />;
}

/** Page title + one-line description (+ optional action on the right), same on every dashboard page. */
export function PageHeader({ title, sub, action, meta }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; meta?: ReactNode }) {
  return (
    <div className="rise mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{title}</h1>
        {sub && <p className="mt-1 text-[15px] text-muted">{sub}</p>}
        {meta}
      </div>
      {action}
    </div>
  );
}
