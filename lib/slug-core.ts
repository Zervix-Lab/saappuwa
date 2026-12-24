/** Slug rules without Zod (safe to import in client components). */

/**
 * Words that can never be a stall slug (they are, or may become, app routes).
 * "si"/"en" are locale prefixes: saappuwa.com/si is the Sinhala site.
 */
export const RESERVED_SLUGS = new Set([
  "admin", "dashboard", "login", "logout", "register", "explore", "api", "settings", "pricing",
  "about", "contact", "terms", "privacy", "help", "support", "saappu", "saappuwa", "zervix",
  "www", "app", "static", "_next", "si", "en", "auth", "billing", "preview", "opengraph-image",
  "verify", "forgot", "reset", "sitemap", "robots",
]);

/** 3–30 chars, a-z 0-9 and hyphens, no leading/trailing hyphen. */
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;

/** Best-effort conversion of a shop name into a slug suggestion. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 30)
    .replace(/-+$/g, "");
}
