import type { Locale } from "./i18n/config";

/** All dates shown to sellers/admins are Sri Lanka time. */
export const TZ = "Asia/Colombo";

export function formatDate(d: Date | string | number | null | undefined, lang: Locale, withTime = false): string {
  if (!d) return "";
  return new Intl.DateTimeFormat(lang === "si" ? "si-LK" : "en-LK", {
    timeZone: TZ,
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(new Date(d));
}

/** "YYYY-MM-DD" for today in Sri Lanka (value for <input type="date">). */
export function todayLk(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** "YYYY-MM-DD" (a Sri Lankan calendar day) → that day at noon Sri Lanka time (+05:30), or null. */
export function parseLkDate(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00+05:30`);
  return Number.isNaN(d.getTime()) || todayLk(d) !== s ? null : d;
}

/** Whole days from now until `d` (negative if past). */
export const daysUntil = (d: Date, now = Date.now()) => Math.ceil((d.getTime() - now) / 864e5);
