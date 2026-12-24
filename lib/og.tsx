import { ImageResponse } from "next/og";

/**
 * Helpers for the shop/item share images (WhatsApp/Facebook link previews).
 * Everything is defensive: a missing photo or font must never break the image.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/jpeg";

/**
 * next/og only renders PNG: 0.7–1.2 MB for a photo card, too big for WhatsApp
 * previews (they skip images over ~300 KB) and slow on mobile data. Re-encode
 * as JPEG with sharp (server-only; already a Next.js dependency): ~60–120 KB.
 */
export async function asJpeg(png: Response): Promise<Response> {
  const sharp = (await import("sharp")).default;
  const jpg = await sharp(Buffer.from(await png.arrayBuffer()))
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "content-type": OG_TYPE } });
}
export const INK = "#0B0D12";
export const MUTED = "#5B6270";
export const WA = "#25D366";

/**
 * The image renderer (Satori) has no complex-script shaping: Sinhala vowel
 * signs come out in the wrong order. So Sinhala text is left OUT of share
 * images; WhatsApp/Facebook print the page title (properly shaped) under the image anyway.
 */
const SINHALA = /[඀-෿]/;
export const hasSinhala = (s: string) => SINHALA.test(s);
export const latinOnly = (s: string) => (hasSinhala(s) ? "" : s);

const fontCache = new Map<string, Promise<ArrayBuffer | null>>();

/** Google Fonts subset containing only `text`'s glyphs (a few KB), as TTF for the renderer. */
function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  const key = `${family}:${weight}:${text}`;
  let p = fontCache.get(key);
  if (!p) {
    p = (async () => {
      try {
        const css = await fetch(
          `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`,
          { signal: AbortSignal.timeout(3000) },
        ).then((r) => (r.ok ? r.text() : ""));
        const url = /src: url\((.+?)\) format\('(opentype|truetype)'\)/.exec(css)?.[1];
        if (!url) return null;
        const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
        return res.ok ? await res.arrayBuffer() : null;
      } catch {
        return null;
      }
    })();
    if (fontCache.size > 500) fontCache.clear();
    fontCache.set(key, p);
  }
  return p;
}

type Font = { name: string; data: ArrayBuffer; weight: 400 | 800; style: "normal" };

/** Inter (subset to the glyphs used) in two weights. */
export async function ogFonts(text: string): Promise<Font[]> {
  const chars = [...new Set(text + "Rs.0123456789 saappuwa.com/WhatsApp·…Order onSld ut")].join("");
  const [inter8, inter4] = await Promise.all([googleFont("Inter", 800, chars), googleFont("Inter", 400, chars)]);
  const out: Font[] = [];
  if (inter8) out.push({ name: "Inter", data: inter8, weight: 800, style: "normal" });
  if (inter4) out.push({ name: "Inter", data: inter4, weight: 400, style: "normal" });
  return out;
}

/** Fetch an image and inline it (so a dead URL just means "no photo", not a crashed render). */
export async function dataUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export const clipText = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export const FONT_STACK = "Inter, sans-serif";

export function Wordmark({ size = 40 }: { size?: number }) {
  return (
    <div style={{ display: "flex", fontSize: size, fontWeight: 800, letterSpacing: -size * 0.035, color: INK }}>
      Saappuwa<span style={{ color: "#F5B700" }}>.</span>
    </div>
  );
}

/** Generic Saappuwa card: closed / unknown shops (nothing about the shop is shown). */
export async function brandImage(line: string) {
  return asJpeg(new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 90px",
          background: "radial-gradient(ellipse at 72% 45%, #FFFFFF 0%, #E9EDF2 45%, #CDD4DE 100%)",
          fontFamily: FONT_STACK,
        }}
      >
        <Wordmark size={110} />
        <div style={{ display: "flex", marginTop: 24, fontSize: 40, color: MUTED }}>{line}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts(line) },
  ));
}
