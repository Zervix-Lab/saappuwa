"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import { reorderItemsAction, setStockAction } from "@/app/[lang]/dashboard/actions";
import type { Dict } from "@/lib/i18n";
import { cldUrl } from "@/lib/cld-url";
import { errText } from "./errors";
import { Alert } from "./ui";

export type ListItem = { id: string; name: string; price: number; inStock: boolean; cover: string | null; href: string };

const rs = (n: number) => `Rs. ${n.toLocaleString("en-LK")}`;

/**
 * Sortable items: drag the handle (pointer events, works with touch) or use the
 * up/down buttons (keyboard / screen readers). Saves once per drop.
 */
export function ItemsList({ t, initial }: { t: Dict["dash"]; initial: ListItem[] }) {
  const [items, setItems] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const [query, setQuery] = useState("");
  const [note, setNote] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [, start] = useTransition();
  const rows = useRef(new Map<string, HTMLLIElement>());
  const before = useRef<ListItem[]>(initial);
  const live = useRef(items);
  live.current = items;

  function save(next: ListItem[], prev: ListItem[]) {
    if (next.every((it, i) => it.id === prev[i]?.id)) return;
    start(async () => {
      const r = await reorderItemsAction(next.map((i) => i.id));
      if (r.ok) setNote({ tone: "ok", text: t.items.orderSaved });
      else {
        setItems(prev);
        setNote({ tone: "error", text: errText(t.errors, r.error) });
      }
    });
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    setItems(next);
    save(next, items);
  }

  function onDown(e: RPointerEvent<HTMLButtonElement>, id: string) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    before.current = live.current;
    setDragId(id);
    setNote(null);
  }

  function onMove(e: RPointerEvent<HTMLButtonElement>) {
    if (!dragId) return;
    const y = e.clientY;
    if (y < 72) window.scrollBy(0, -12);
    else if (y > window.innerHeight - 96) window.scrollBy(0, 12);
    // Compare only with neighbours: cheap even for 150 items.
    const list = live.current;
    const i = list.findIndex((it) => it.id === dragId);
    const mid = (k: number) => {
      const r = rows.current.get(list[k].id)?.getBoundingClientRect();
      return r ? r.top + r.height / 2 : NaN;
    };
    let target = i;
    while (target > 0 && y < mid(target - 1)) target--;
    if (target === i) while (target < list.length - 1 && y > mid(target + 1)) target++;
    if (target !== i) {
      const next = [...list];
      const [it] = next.splice(i, 1);
      next.splice(target, 0, it);
      live.current = next;
      setItems(next);
    }
  }

  function onUp() {
    if (!dragId) return;
    setDragId(null);
    save(live.current, before.current);
  }

  function toggle(id: string, inStock: boolean) {
    setNote(null);
    setItems((cur) => cur.map((it) => (it.id === id ? { ...it, inStock } : it)));
    start(async () => {
      const r = await setStockAction(id, inStock);
      if (!r.ok) {
        setItems((cur) => cur.map((it) => (it.id === id ? { ...it, inStock: !inStock } : it)));
        setNote({ tone: "error", text: errText(t.errors, r.error) });
      }
    });
  }

  // search + filter (reordering only makes sense on the full list)
  const shown = items.filter(
    (it) => (filter === "all" || (filter === "in" ? it.inStock : !it.inStock)) && (!query.trim() || it.name.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const canReorder = filter === "all" && !query.trim() && items.length > 1;
  const counts = { all: items.length, in: items.filter((i) => i.inStock).length, out: items.filter((i) => !i.inStock).length };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex min-w-0 gap-1 overflow-x-auto rounded-full bg-white p-1 ring-1 ring-ink/5" role="tablist" aria-label={t.items.title}>
          {(["all", "in", "out"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`press inline-flex min-h-10 flex-1 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2 text-[13px] font-semibold transition-colors sm:flex-none sm:px-3 sm:text-sm ${filter === f ? "bg-ink text-white" : "text-ink/65 hover:text-ink"}`}
            >
              {f === "all" ? t.items.all : f === "in" ? t.items.inStock : t.items.soldOut}
              <span className={`ml-1 text-xs sm:ml-1.5 ${filter === f ? "text-white/70" : "text-muted"}`}>{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.items.search}
            aria-label={t.items.search}
            className="w-full rounded-full bg-white py-2.5 pl-10 pr-4 text-[15px] ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-turmeric"
          />
        </div>
      </div>
      {items.length > 1 && <p className="text-sm text-muted">{canReorder ? t.items.reorderHint : t.items.reorderOff}</p>}

      {shown.length === 0 ? (
        <p className="rounded-3xl bg-white px-5 py-10 text-center text-muted ring-1 ring-ink/5">{t.items.noMatch}</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((it, n) => {
            const idx = items.findIndex((x) => x.id === it.id);
            return (
              <li
                key={it.id}
                ref={(el) => {
                  if (el) rows.current.set(it.id, el);
                  else rows.current.delete(it.id);
                }}
                style={n < 8 ? ({ "--i": n } as CSSProperties) : undefined}
                className={`group ${n < 8 ? "rise" : ""} flex items-center gap-2.5 rounded-3xl bg-white p-2 pr-2 sm:pr-3 shadow-[0_14px_30px_-26px_rgb(15_23_42/0.5)] ring-1 ring-ink/5 transition-shadow hover:ring-ink/10 sm:gap-3 ${
                  dragId === it.id ? "relative z-10 shadow-[0_22px_44px_-16px_rgb(15_23_42/0.45)] ring-2 ring-turmeric" : ""
                }`}
              >
                {canReorder ? (
                  <button
                    type="button"
                    aria-label={t.items.reorderHint}
                    onPointerDown={(e) => onDown(e, it.id)}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    tabIndex={-1}
                    className="grid h-14 w-9 shrink-0 cursor-grab touch-none place-items-center rounded-xl text-ink/30 hover:text-ink active:cursor-grabbing"
                  >
                    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
                      {[6, 12, 18].map((cy) => (
                        <g key={cy}>
                          <circle cx="9" cy={cy} r="1.6" />
                          <circle cx="15" cy={cy} r="1.6" />
                        </g>
                      ))}
                    </svg>
                  </button>
                ) : (
                  <span className="w-1" aria-hidden />
                )}

                {/* photo (mouse shortcut; the name link below is the accessible one) */}
                <Link href={it.href} tabIndex={-1} aria-hidden className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-bg ring-1 ring-ink/5">
                  {it.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
                    <img src={cldUrl(it.cover, { w: 128, h: 128 })} alt="" loading="lazy" className={`size-full object-cover ${it.inStock ? "" : "opacity-60 grayscale"}`} />
                  ) : (
                    <span className="grid size-full place-items-center text-xl font-extrabold text-ink/25">{it.name.slice(0, 1).toUpperCase()}</span>
                  )}
                </Link>

                {/* phones: name, price, then the stock switch underneath; wider: switch on the right */}
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <Link href={it.href} className="block min-w-0 max-w-full rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-turmeric/60">
                    <span className="block truncate text-[15px] font-bold leading-snug">{it.name}</span>
                    <span className="block text-[15px] font-semibold leading-snug text-ink/70">{rs(it.price)}</span>
                  </Link>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={it.inStock}
                    onClick={() => toggle(it.id, !it.inStock)}
                    className={`press inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-1 pr-3 text-xs font-bold transition-colors ${it.inStock ? "bg-wa/15 text-wa-dark" : "bg-chili/10 text-chili"}`}
                  >
                    <span className={`relative block h-5 w-9 shrink-0 rounded-full transition-colors sm:h-6 sm:w-10 ${it.inStock ? "bg-wa" : "bg-ink/20"}`} aria-hidden>
                      <span
                        className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow transition-transform sm:left-1 sm:top-1 ${it.inStock ? "translate-x-4" : "translate-x-0"}`}
                      />
                    </span>
                    {it.inStock ? t.items.inStock : t.items.soldOut}
                  </button>
                </div>

                {canReorder && (
                  <div className="flex shrink-0 flex-col sm:flex-row">
                    <button type="button" onClick={() => move(idx, idx - 1)} disabled={idx === 0} aria-label={`${t.items.moveUp}: ${it.name}`} className="grid size-9 place-items-center rounded-full text-ink/45 hover:bg-bg hover:text-ink disabled:opacity-20">
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                        <path d="m6 15 6-6 6 6" />
                      </svg>
                    </button>
                    <button type="button" onClick={() => move(idx, idx + 1)} disabled={idx === items.length - 1} aria-label={`${t.items.moveDown}: ${it.name}`} className="grid size-9 place-items-center rounded-full text-ink/45 hover:bg-bg hover:text-ink disabled:opacity-20">
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  </div>
                )}
                <Link href={it.href} aria-label={`${t.items.edit}: ${it.name}`} className="hidden size-9 shrink-0 place-items-center rounded-full text-ink/35 hover:bg-bg hover:text-ink sm:grid">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <div aria-live="polite">{note && <Alert tone={note.tone}>{note.text}</Alert>}</div>
    </div>
  );
}
