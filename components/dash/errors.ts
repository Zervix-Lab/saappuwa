import type { Dict } from "@/lib/i18n";

/** Error code → translated message. Plain module: safe in server AND client components. */
export const errText = (t: Dict["dash"]["errors"], code: string | undefined) => (t as Record<string, string>)[code ?? ""] ?? t.generic;
