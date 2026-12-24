/**
 * Normalize Sri Lankan mobile numbers to E.164 (+94XXXXXXXXX).
 * Accepts "077 123 4567", "0771234567", "771234567", "94771234567", "+94 77-123-4567".
 * Returns null if it isn't a valid Sri Lankan mobile number (07X…).
 */
export function normalizeLkMobile(input: string): string | null {
  let d = input.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("0094")) d = d.slice(4);
  else if (d.startsWith("94")) d = d.slice(2);
  else if (d.startsWith("0")) d = d.slice(1);
  return /^7\d{8}$/.test(d) ? `+94${d}` : null;
}

/** +94771234567 → 077 123 4567 (for display / editing). */
export function formatLkMobile(e164: string | null | undefined): string {
  if (!e164 || !/^\+94\d{9}$/.test(e164)) return e164 ?? "";
  const n = `0${e164.slice(3)}`;
  return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
}
