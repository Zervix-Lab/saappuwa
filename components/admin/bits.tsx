import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

/** Server-rendered list helpers (no JS): filter tabs, GET search form, pager, key/value rows. */

export function FilterTabs({ base, current, options, extra = {} }: { base: string; current: string; options: { value: string; label: string }[]; extra?: Record<string, string> }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <div className="flex gap-1 whitespace-nowrap">
        {options.map((o) => {
          const qs = new URLSearchParams({ ...extra, status: o.value }).toString();
          return (
            <Link
              key={o.value}
              href={`${base}?${qs}`}
              aria-current={o.value === current ? "true" : undefined}
              className={`press inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-semibold ring-1 transition-colors ${o.value === current ? "bg-ink text-white ring-ink" : "bg-white text-ink/70 ring-ink/10 hover:bg-bg hover:text-ink"}`}
            >
              {o.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function SearchForm({ action, q, placeholder, hidden = {} }: { action: string; q: string; placeholder: string; hidden?: Record<string, string> }) {
  return (
    <form action={action} method="get" role="search" className="flex gap-2">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="relative min-w-0 flex-1">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
          <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
        </svg>
        <input
          name="q"
          defaultValue={q}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full rounded-full bg-white py-2.5 pl-10 pr-4 text-[15px] ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-turmeric"
        />
      </div>
      <button type="submit" className="press rounded-full bg-ink px-5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5">
        Search
      </button>
    </form>
  );
}

export type FilterField =
  | { name: string; label: string; kind: "select"; value: string; options: { value: string; label: string }[]; anyLabel?: string }
  | { name: string; label: string; kind: "date" | "text"; value: string; placeholder?: string };

const fieldCls = "h-11 w-full rounded-xl bg-bg px-3 text-[16px] text-ink ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-turmeric";

/**
 * Search box + a "Filters" panel + chips for whatever is applied. Server-rendered and
 * JS-free: it is a GET form (native <details> for the panel), so every filter lives in
 * the URL: shareable, bookmarkable, and kept by the pager and the status tabs.
 * `hidden` = params that must survive an apply/reset (e.g. the status tab).
 */
export function FilterBar({ action, q, placeholder, fields, hidden = {} }: { action: string; q: string; placeholder: string; fields: FilterField[]; hidden?: Record<string, string> }) {
  const active = fields.filter((f) => f.value);
  const shown = (f: FilterField) => (f.kind === "select" ? (f.options.find((o) => o.value === f.value)?.label ?? f.value) : f.value);
  const params: Record<string, string> = { ...hidden, ...(q ? { q } : {}), ...Object.fromEntries(active.map((f) => [f.name, f.value])) };
  const without = (key: string) => {
    const p = { ...params };
    delete p[key];
    const qs = new URLSearchParams(p).toString();
    return qs ? `${action}?${qs}` : action;
  };
  const resetQs = new URLSearchParams(hidden).toString();
  const reset = resetQs ? `${action}?${resetQs}` : action;
  const chips = [...(q ? [{ key: "q", text: `Search: “${q}”` }] : []), ...active.map((f) => ({ key: f.name, text: `${f.label}: ${shown(f)}` }))];
  return (
    <form action={action} method="get" role="search" className="space-y-3" data-testid="filter-bar">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
          </svg>
          <input
            name="q"
            defaultValue={q}
            placeholder={placeholder}
            aria-label={placeholder}
            className="h-11 w-full rounded-full bg-white pl-10 pr-4 text-[16px] ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-turmeric"
          />
        </div>
        <button type="submit" className="press h-11 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5">
          Search
        </button>
      </div>

      {fields.length > 0 && (
        <details open={active.length > 0} className="group rounded-3xl bg-white shadow-[0_18px_40px_-30px_rgb(15_23_42/0.4)] ring-1 ring-ink/5" data-testid="filter-panel">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-4 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60 [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              Filters
              {active.length > 0 && (
                <span data-testid="filter-count" className="grid min-w-5 place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-white">
                  {active.length}
                </span>
              )}
            </span>
            <svg viewBox="0 0 24 24" className="size-4 text-muted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map((f) => (
              <label key={f.name} className="block space-y-1">
                <span className="text-xs font-semibold text-muted">{f.label}</span>
                {f.kind === "select" ? (
                  <select name={f.name} defaultValue={f.value} className={fieldCls}>
                    <option value="">{f.anyLabel ?? "Any"}</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input name={f.name} type={f.kind} defaultValue={f.value} placeholder={f.kind === "text" ? f.placeholder : undefined} maxLength={f.kind === "text" ? 60 : undefined} className={fieldCls} />
                )}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
            <button type="submit" data-testid="filter-apply" className="press h-11 rounded-full bg-ink px-6 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5">
              Apply filters
            </button>
            <Link href={reset} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
              Reset all
            </Link>
          </div>
        </details>
      )}

      {chips.length > 0 && (
        <ul className="flex flex-wrap items-center gap-2" aria-label="Applied filters" data-testid="filter-chips">
          {chips.map((c) => (
            <li key={c.key} className="min-w-0 max-w-full">
              <Link href={without(c.key)} aria-label={`Remove: ${c.text}`} className="press pop inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full bg-ink/5 py-1 pl-3 pr-2 text-sm font-semibold text-ink transition-colors hover:bg-ink/10">
                <span className="truncate">{c.text}</span>
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-ink/10 text-xs" aria-hidden>
                  ✕
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={reset} className="inline-flex min-h-9 items-center px-2 text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
              Clear all
            </Link>
          </li>
        </ul>
      )}
    </form>
  );
}

/** Keep only the params that have a value (for links and the pager). */
export const compact = (o: Record<string, string | undefined | false>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter((e): e is [string, string] => typeof e[1] === "string" && e[1] !== ""));
/** A query value that must be one of `allowed`, otherwise "". */
export const pick = <T extends string>(v: unknown, allowed: readonly T[]): T | "" => (typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : "");
/**
 * A GET form sends every field, empty ones too (`?q=&role=super&sort=`). If any param came in empty,
 * redirect to the same page with only the filled ones, so URLs stay short and shareable.
 */
export function tidyUrl(base: string, sp: Record<string, string | string[] | undefined>) {
  const clean = new URLSearchParams();
  let dirty = false;
  for (const [k, v] of Object.entries(sp)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (typeof val === "string" && val.trim() !== "") clean.set(k, val);
    else dirty = true;
  }
  if (dirty) redirect(clean.size ? `${base}?${clean}` : base);
}
/** A YYYY-MM-DD date, otherwise "". */
export const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

export function Pager({ base, page, pages, params = {} }: { base: string; page: number; pages: number; params?: Record<string, string> }) {
  if (pages <= 1) return null;
  const href = (p: number) => `${base}?${new URLSearchParams({ ...params, page: String(p) })}`;
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-3 pt-2 text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className="press inline-flex min-h-10 items-center rounded-full bg-white px-4 font-semibold ring-1 ring-ink/10 transition-colors hover:bg-bg">
          ← Prev
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className="press inline-flex min-h-10 items-center rounded-full bg-white px-4 font-semibold ring-1 ring-ink/10 transition-colors hover:bg-bg">
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function KV({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 break-words font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const PAY_TONE: Record<string, string> = {
  pending: "bg-turmeric/20 text-ink",
  approved: "bg-wa/15 text-wa-dark",
  rejected: "bg-chili/10 text-chili",
};

export function Pill({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{children}</span>;
}

export const pageNum = (v: unknown) => Math.max(1, Math.min(1000, Number.parseInt(typeof v === "string" ? v : "1", 10) || 1));
export const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Page title + one line of help + optional count on the right: the same on every admin page. */
export function AdminHeader({ title, sub, meta }: { title: ReactNode; sub?: ReactNode; meta?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{title}</h1>
        {sub && <p className="mt-1 text-[15px] text-muted">{sub}</p>}
      </div>
      {meta && <span className="shrink-0 pb-1 text-sm text-muted">{meta}</span>}
    </div>
  );
}

/** Round initial for a shop / person. */
export function Avatar({ text, size = "md", tone = "bg-turmeric/25" }: { text: string; size?: "md" | "lg"; tone?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl font-extrabold ${tone} ${size === "lg" ? "size-14 text-2xl" : "size-11 text-lg"}`} aria-hidden>
      {(text.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

/** Section heading inside an admin card. */
export const H2 = ({ children }: { children: ReactNode }) => <h2 className="font-extrabold tracking-[-0.02em]">{children}</h2>;
