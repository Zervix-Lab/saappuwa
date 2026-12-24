import { en, type Dict } from "./en";
import { si } from "./si";
import type { Locale } from "./config";

export * from "./config";
export type { Dict };

const DICTS: Record<Locale, Dict> = { en, si };
export const getDict = (l: Locale): Dict => DICTS[l];

export { fill } from "./fill";
