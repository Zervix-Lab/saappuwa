import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cardCls } from "@/components/dash/ui";
import { cldUrl } from "@/lib/cld-url";
import { sellerPage } from "@/lib/dash";
import { fill, getDict, localePath } from "@/lib/i18n";
import { asLocale } from "@/lib/i18n/meta";
import { getClickStats, STAT_RANGES, type DayStat, type StatRange } from "@/lib/services/stats";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/stats">): Promise<Metadata> {
  return { title: getDict(asLocale((await params).lang)).dash.stats.title };
}

type S = ReturnType<typeof getDict>["dash"]["stats"];

/** Clean y-axis ticks: whole numbers, 0 and up to 4 steps of 1/2/5 × 10ⁿ that cover `max`. */
function ticks(max: number) {
  if (max <= 4) return { top: 4, list: [0, 1, 2, 3, 4] };
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((st) => st >= raw) ?? 10 * pow;
  const top = Math.ceil(max / step) * step;
  return { top, list: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

const clicksText = (s: S, n: number) => (n === 1 ? s.clickOne : fill(s.clicks, { n: n.toLocaleString("en-LK") }));

function Delta({ s, cur, prev, days, dark }: { s: S; cur: number; prev: number; days: number; dark?: boolean }) {
  if (cur === 0 && prev === 0) return null;
  const diff = cur - prev;
  const text = diff > 0 ? fill(s.vsUp, { n: diff, days }) : diff < 0 ? fill(s.vsDown, { n: -diff, days }) : fill(s.vsSame, { days });
  const arrow = (
    <svg viewBox="0 0 24 24" className={`mt-px size-3.5 shrink-0 ${diff < 0 ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={diff === 0 ? "M5 12h14" : "M12 19V5M6 11l6-6 6 6"} />
    </svg>
  );
  if (dark)
    return (
      <p className="mt-3 inline-flex max-w-full items-start gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/85">
        {arrow}
        <span className="min-w-0">{text}</span>
      </p>
    );
  // small tiles: plain text; the arrow carries the direction colour
  return (
    <p className="mt-2 flex items-start gap-1 text-xs font-medium leading-snug text-ink/70">
      <span className={diff > 0 ? "text-wa-dark" : diff < 0 ? "text-chili" : "text-muted"}>{arrow}</span>
      <span className="min-w-0">{text}</span>
    </p>
  );
}

/** Single-series column chart (server-rendered; CSS-only hover/focus tooltips, table fallback below). */
function DailyChart({ s, daily, fmtShort, fmtLong, empty }: { s: S; daily: DayStat[]; fmtShort: (d: string) => string; fmtLong: (d: string) => string; empty: ReactNode }) {
  const totals = daily.map((d) => d.orders + d.chats);
  const max = Math.max(0, ...totals);
  const { top, list } = ticks(max);
  const peak = max > 0 ? totals.lastIndexOf(max) : -1;
  const n = daily.length;
  const showX = (k: number) => (n <= 7 ? true : (n - 1 - k) % 7 === 0);
  return (
    <div>
      <div className="relative mt-6 h-44 sm:h-52">
        {/* gridlines + y ticks */}
        {list.map((v) => (
          <div key={v} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${(v / top) * 100}%` }} aria-hidden>
            <span className="w-6 translate-y-1/2 text-right text-xs tabular-nums text-muted">{v}</span>
            <span className={`h-px flex-1 translate-y-1/2 ${v === 0 ? "bg-ink/25" : "bg-line"}`} />
          </div>
        ))}
        <ol className="absolute inset-y-0 left-8 right-0 flex gap-[2px]" aria-label={s.daily}>
          {daily.map((d, k) => {
            const total = totals[k];
            const h = (total / top) * 100;
            const label = `${fmtLong(d.date)}: ${clicksText(s, total)} (${fill(s.tipBreakdown, { o: d.orders, c: d.chats })})`;
            const align = k < n * 0.25 ? "left-0" : k >= n * 0.75 ? "right-0" : "left-1/2 -translate-x-1/2";
            return (
              <li key={d.date} tabIndex={0} aria-label={label} className="group relative flex-1 cursor-default rounded-md outline-none focus-visible:bg-turmeric/15">
                {total > 0 && (
                  <span
                    className="absolute bottom-0 left-1/2 w-[70%] max-w-6 -translate-x-1/2 rounded-t-[4px] bg-chart transition-opacity group-hover:opacity-75 group-focus-visible:opacity-75"
                    style={{ height: `${h}%` }}
                    aria-hidden
                  />
                )}
                {k === peak && (
                  <span className="absolute left-1/2 -translate-x-1/2 pb-1 text-xs font-bold tabular-nums text-ink group-hover:invisible group-focus-visible:invisible" style={{ bottom: `${h}%` }} aria-hidden>
                    {total}
                  </span>
                )}
                {/* tooltip: value first, then the day */}
                <span
                  className={`pointer-events-none absolute z-10 hidden w-max rounded-xl bg-white px-3 py-2 text-left shadow-[0_12px_30px_-10px_rgb(15_23_42/0.35)] ring-1 ring-ink/10 group-hover:block group-focus-visible:block ${align}`}
                  style={{ bottom: `calc(${Math.min(h, 100)}% + 8px)` }}
                  aria-hidden
                >
                  <span className="block text-sm font-extrabold text-ink">{clicksText(s, total)}</span>
                  <span className="block text-xs font-medium text-muted">{fmtLong(d.date)}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                    <span className="h-0.5 w-3 rounded-full bg-chart" /> {fill(s.tipBreakdown, { o: d.orders, c: d.chats })}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
        {max === 0 && <div className="absolute inset-y-0 left-8 right-0 grid place-items-center">{empty}</div>}
      </div>
      {/* x labels */}
      <div className="ml-8 mt-2 flex gap-[2px]" aria-hidden>
        {daily.map((d, k) => (
          <span key={d.date} className="relative h-4 flex-1">
            {showX(k) && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-muted">{fmtShort(d.date)}</span>}
          </span>
        ))}
      </div>

      <details className="group/t mt-5 border-t border-line pt-4">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-ink/70 hover:text-ink [&::-webkit-details-marker]:hidden">
          <svg viewBox="0 0 24 24" className="size-4 transition-transform group-open/t:rotate-90" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
            <path d="m9 6 6 6-6 6" />
          </svg>
          {s.table}
        </summary>
        <div className="mt-3 max-h-80 overflow-auto rounded-2xl ring-1 ring-ink/5">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-bg text-left text-xs text-muted">
              <tr>
                <th className="px-3 py-2 font-semibold">{s.day}</th>
                <th className="px-3 py-2 text-right font-semibold">{s.orders}</th>
                <th className="px-3 py-2 text-right font-semibold">{s.chats}</th>
                <th className="px-3 py-2 text-right font-semibold">{s.total}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...daily].reverse().map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="whitespace-nowrap px-3 py-2">{fmtLong(d.date)}</td>
                  <td className="px-3 py-2 text-right">{d.orders}</td>
                  <td className="px-3 py-2 text-right">{d.chats}</td>
                  <td className="px-3 py-2 text-right font-semibold">{d.orders + d.chats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/** WhatsApp button clicks, last 7 or 30 days. Plain links switch the range (no JS). */
export default async function StatsPage({ params, searchParams }: PageProps<"/[lang]/dashboard/stats">) {
  const { lang, stall, t } = await sellerPage((await params).lang, "/dashboard/stats");
  const s = t.stats;
  const days: StatRange = (await searchParams).range === "30" ? 30 : 7;
  const st = await getClickStats(stall._id, days);
  const neverLive = stall.status === "draft" || (stall.status === "pending_payment" && !stall.expiresAt) || (stall.status === "payment_submitted" && !stall.expiresAt);

  const loc = lang === "si" ? "si-LK" : "en-GB";
  const dt = (d: string) => new Date(`${d}T00:00:00Z`);
  const fmtLong = (d: string) => dt(d).toLocaleDateString(loc, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const fmtShort = (d: string) => dt(d).toLocaleDateString(loc, days === 7 ? { weekday: "short", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" });

  const totals = st.daily.map((d) => d.orders + d.chats);
  const best = Math.max(0, ...totals);
  const bestDay = best > 0 ? st.daily[totals.lastIndexOf(best)] : null;
  const shareHref = localePath(lang, "/dashboard/share");

  const empty = (
    <div className="max-w-xs rounded-2xl bg-white/90 px-4 py-3 text-center text-sm shadow-sm ring-1 ring-ink/5 backdrop-blur">
      <p className="font-medium text-ink/80">{neverLive ? s.notLive : s.empty}</p>
      {!neverLive && (
        <Link href={shareHref} className="mt-2 inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-semibold text-white">
          {s.shareCta}
        </Link>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em]">{s.title}</h1>
          <p className="mt-1 text-[15px] text-muted">{t.subs.stats}</p>
        </div>
        <nav className="flex rounded-full bg-white p-1 ring-1 ring-ink/5" aria-label={s.title}>
          {STAT_RANGES.map((r) => (
            <Link
              key={r}
              href={`${localePath(lang, "/dashboard/stats")}${r === 7 ? "" : "?range=30"}`}
              aria-current={r === days ? "page" : undefined}
              className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-3.5 text-sm font-semibold ${r === days ? "bg-ink text-white" : "text-ink/65 hover:text-ink"}`}
            >
              {fill(s.range, { days: r })}
            </Link>
          ))}
        </nav>
      </div>

      {/* headline numbers */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-[1.35fr_1fr_1fr]">
        <div className="col-span-2 rounded-3xl bg-ink p-5 text-white shadow-[0_24px_50px_-28px_rgb(11_13_18/0.8)] sm:col-span-1 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-white/70">
            <span className="size-2 rounded-full bg-wa" aria-hidden /> {s.orders}
          </p>
          <p data-testid="stat-orders" className="mt-1 text-[3.25rem] font-extrabold leading-none tracking-[-0.04em]">
            {st.orders}
          </p>
          <Delta s={s} cur={st.orders} prev={st.prev.orders} days={days} dark />
        </div>
        <div className={`${cardCls} min-w-0`}>
          <p className="text-sm font-semibold text-muted">{s.chats}</p>
          <p data-testid="stat-chats" className="mt-1 text-3xl font-extrabold tracking-[-0.03em]">
            {st.chats}
          </p>
          <Delta s={s} cur={st.chats} prev={st.prev.chats} days={days} />
        </div>
        <div className={`${cardCls} min-w-0`}>
          <p className="text-sm font-semibold text-muted">{s.busiest}</p>
          {bestDay ? (
            <>
              <p className="mt-1 text-xl font-extrabold leading-tight tracking-[-0.02em]">{fmtLong(bestDay.date)}</p>
              <p className="mt-1 text-sm font-semibold text-ink/70">{clicksText(s, best)}</p>
            </>
          ) : (
            <p className="mt-2 text-sm font-medium text-muted">{s.busiestNone}</p>
          )}
        </div>
      </section>

      {/* per day */}
      <section className={cardCls} aria-labelledby="daily-h">
        <h2 id="daily-h" className="text-lg font-bold">
          {s.daily}
        </h2>
        <p className="mt-0.5 text-sm text-muted">{s.dailySub}</p>
        <DailyChart s={s} daily={st.daily} fmtShort={fmtShort} fmtLong={fmtLong} empty={empty} />
      </section>

      {/* per item */}
      <section className={cardCls} aria-labelledby="per-item-h">
        <h2 id="per-item-h" className="text-lg font-bold">
          {s.perItem}
        </h2>
        {st.orders === 0 ? (
          <p className="mt-2 text-sm text-muted">{neverLive ? s.notLive : s.empty}</p>
        ) : (
          <ol className="mt-4 space-y-4" data-testid="per-item">
            {st.perItem.map((i, k) => {
              const pct = Math.round((i.clicks / Math.max(1, st.orders)) * 100);
              return (
                <li key={i.id} className={`flex items-center gap-3 ${i.clicks ? "" : "opacity-60"}`}>
                  <span className="w-4 shrink-0 text-right text-xs font-bold tabular-nums text-muted">{k + 1}</span>
                  <Link href={localePath(lang, `/dashboard/items/${i.id}`)} className="size-11 shrink-0 overflow-hidden rounded-xl bg-bg ring-1 ring-ink/5" tabIndex={-1} aria-hidden>
                    {i.cover && (
                      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the resizing
                      <img src={cldUrl(i.cover, { w: 88, h: 88 })} alt="" width={44} height={44} loading="lazy" className="size-full object-cover" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <Link href={localePath(lang, `/dashboard/items/${i.id}`)} className="-my-2 block truncate py-2 text-[15px] font-semibold hover:underline">
                        {i.name}
                      </Link>
                      <p className="shrink-0 text-sm font-bold tabular-nums">{i.clicks ? clicksText(s, i.clicks) : <span className="font-medium text-muted">{s.noClicksItem}</span>}</p>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg">
                        {i.clicks > 0 && <div className="h-full rounded-full bg-chart" style={{ width: `${(i.clicks / st.max) * 100}%` }} />}
                      </div>
                      {i.clicks > 0 && <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted" title={fill(s.share, { pct })}>{pct}%</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-5 flex gap-2 rounded-2xl bg-bg px-4 py-3 text-xs text-muted">
          <svg viewBox="0 0 24 24" className="mt-px size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01" />
          </svg>
          {s.hint}
        </p>
      </section>
    </div>
  );
}
