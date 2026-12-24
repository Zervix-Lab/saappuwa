import { ImageResponse } from "next/og";
import { cldJpg } from "@/lib/cld-url";
import { readableOn } from "@/lib/color";
import { getDict } from "@/lib/i18n";
import { brandImage, clipText, dataUrl, FONT_STACK, INK, latinOnly, MUTED, OG_SIZE, OG_TYPE, asJpeg, ogFonts, WA } from "@/lib/og";
import { getPublicStall } from "@/lib/services/public";
import { displayUrl } from "@/lib/site";

export const alt = "Saappuwa shop";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 300;
// Cached like the pages (built on first request, refreshed by revalidateStallPages).
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

// Share images use English chrome in both languages (see lib/og.tsx: no Sinhala shaping).
const EN = getDict("en");

/** Shop share card: logo + name + where, and up to 4 item photos. */
export default async function StallOgImage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicStall(slug);
  if (!data || !data.stall.live) return brandImage(data ? EN.shop.closedTitle : "saappuwa.com");

  const { stall, items } = data;
  const name = clipText(latinOnly(stall.name), 40);
  const where = [EN.dash.categories[stall.category as keyof typeof EN.dash.categories], latinOnly(stall.city)].filter(Boolean).join(" · ");
  const photos = items.flatMap((i) => i.images.slice(0, 1)).slice(0, 4);
  const [logo, ...thumbs] = await Promise.all([
    dataUrl(stall.logo ? cldJpg(stall.logo, 220, 220) : null),
    ...photos.map((id) => dataUrl(cldJpg(id, 260, 260))),
  ]);
  const shown = thumbs.filter((x): x is string => !!x);
  const url = displayUrl(`/${stall.slug}`);
  const initial = latinOnly(stall.name.slice(0, 1).toUpperCase());

  return asJpeg(
    new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#EEF1F6", fontFamily: FONT_STACK }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: shown.length ? 640 : 1200, padding: "60px 64px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                width: 140,
                height: 140,
                borderRadius: 36,
                overflow: "hidden",
                background: stall.accent,
                alignItems: "center",
                justifyContent: "center",
                border: "6px solid #FFFFFF",
              }}
            >
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og
                <img src={logo} width={140} height={140} alt="" style={{ objectFit: "cover" }} />
              ) : (
                <div style={{ display: "flex", fontSize: 72, fontWeight: 800, color: readableOn(stall.accent) }}>{initial}</div>
              )}
            </div>
            {name && <div style={{ display: "flex", marginTop: 30, fontSize: name.length > 18 ? 54 : 68, fontWeight: 800, lineHeight: 1.08, color: INK }}>{name}</div>}
            {where && <div style={{ display: "flex", marginTop: 12, fontSize: 30, color: MUTED }}>{where}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignSelf: "flex-start", padding: "14px 28px", borderRadius: 999, background: WA, color: INK, fontSize: 28, fontWeight: 800 }}>
              Order on WhatsApp
            </div>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: INK }}>
              {url}
              <span style={{ color: "#F5B700" }}>.</span>
            </div>
          </div>
        </div>
        {shown.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", width: 560, padding: "40px 40px 40px 0", gap: 20, alignContent: "center" }}>
            {shown.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og
              <img key={i} src={src} width={shown.length === 1 ? 520 : 250} height={shown.length === 1 ? 520 : 250} alt="" style={{ borderRadius: 32, objectFit: "cover" }} />
            ))}
          </div>
        )}
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts(`${name}${where}${url}${initial}`) },
    ),
  );
}
