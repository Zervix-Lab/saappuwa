import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LANG_COOKIE } from "@/lib/i18n/config";

/**
 * Language routing (pages themselves stay static):
 *  - /si/…        → served as-is
 *  - /en/…         → 308 to the unprefixed URL (English lives at the root)
 *  - /             → 307 to /si if the visitor chose Sinhala
 *                    before (cookie); English is the default otherwise
 *  - paths with capitals → 308 to lowercase (slugs are lowercase)
 *  - everything else is internally rewritten to /en/… (URL unchanged)
 */
export function proxy(req: NextRequest) {
  const url = req.nextUrl.clone();
  const { pathname } = url;
  const first = pathname.split("/")[1];

  // Shop links typed with capitals ("saappuwa.com/Kamala-Cakes") → the real lowercase URL.
  if (pathname !== pathname.toLowerCase()) {
    url.pathname = pathname.toLowerCase();
    return NextResponse.redirect(url, 308);
  }

  // Signed-in areas: pass the exact URL on so the dashboard layout can send
  // signed-out visitors to /login?callbackUrl=<this page> with a real 307.
  const request = pathname.includes("/dashboard") ? { headers: withPath(req) } : undefined;

  if (first === "si") return NextResponse.next({ request });

  if (first === DEFAULT_LOCALE) {
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (pathname === "/") {
    const chosen = req.cookies.get(LANG_COOKIE)?.value;
    if (chosen === "si") {
      url.pathname = `/${chosen}`;
      return NextResponse.redirect(url, 307);
    }
  }

  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, { request });
}

const PATH_HEADER = "x-saappuwa-path";
function withPath(req: NextRequest) {
  const h = new Headers(req.headers);
  h.set(PATH_HEADER, req.nextUrl.pathname + req.nextUrl.search); // overwrites any client-sent value
  return h;
}

export const config = {
  // skip Next internals and any file with an extension (images, icons, fonts…)
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
