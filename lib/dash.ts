import { redirect } from "next/navigation";
import { cache } from "react";
import { requireUser } from "./auth-guards";
import { getDict, localePath, type Locale } from "./i18n";
import { asLocale } from "./i18n/meta";
import { getStallByOwner } from "./services/stall";

/** Per-request cached stall lookup (layout + page share one query). */
export const getOwnStall = cache((ownerId: string) => getStallByOwner(ownerId));

/**
 * Every dashboard page: signed in (→ login, back to `path`), owns a stall
 * (→ onboarding), plus the dashboard strings for the page's language.
 */
export async function sellerPage(rawLang: string, path: string) {
  const lang: Locale = asLocale(rawLang);
  const actor = await requireUser(localePath(lang, path));
  const stall = await getOwnStall(actor.id);
  // Admins don't need a shop: without one they belong in the admin area, not in seller setup.
  if (!stall) redirect(actor.role === "admin" ? "/admin" : localePath(lang, "/dashboard/onboarding"));
  return { lang, actor, stall, t: getDict(lang).dash };
}
