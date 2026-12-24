/** Public base URL (no trailing slash), e.g. https://saappuwa.com. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://saappuwa.com").replace(/\/+$/, "");
export const absoluteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
/** "saappuwa.com/kamala-cakes" style display text. */
export const displayUrl = (path: string) => absoluteUrl(path).replace(/^https?:\/\//, "");
