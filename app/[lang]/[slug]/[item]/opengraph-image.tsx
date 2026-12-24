import { ImageResponse } from "next/og";
import { cldJpg } from "@/lib/cld-url";
import { getDict } from "@/lib/i18n";
import { brandImage, clipText, dataUrl, FONT_STACK, INK, latinOnly, MUTED, OG_SIZE, OG_TYPE, asJpeg, ogFonts, WA, Wordmark } from "@/lib/og";
import { getPublicItem } from "@/lib/services/public";
import { displayUrl } from "@/lib/site";
import { formatRs } from "@/lib/whatsapp";

export const alt = "Item on Saappuwa";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 300;
// Cached like the pages (built on first request, refreshed by revalidateStallPages).
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

const EN = getDict("en");

/** Item share card: big photo, name, price, shop, "Order on WhatsApp". */
export default async function ItemOgImage({ params }: { params: Promise<{ lang: string; slug: string; item: string }> }) {
  const { slug, item: itemSlug } = await params;
  const data = await getPublicItem(slug, itemSlug);
  if (!data || !data.stall.live || !data.item) return brandImage(data && !data.stall.live ? EN.shop.closedTitle : "saappuwa.com");

  const { stall, item } = data;
  // Sinhala names are left out (no shaping in the renderer); the link preview shows the real title as text.
  const name = clipText(latinOnly(item.name), 60);
  const shop = clipText(latinOnly(stall.name), 40);
  const [photo, logo] = await Promise.all([
    dataUrl(item.images[0] ? cldJpg(item.images[0], 630, 630) : null),
    dataUrl(stall.logo ? cldJpg(stall.logo, 96, 96) : null),
  ]);
  const price = `Rs. ${formatRs(item.price)}`;
  const url = displayUrl(`/${stall.slug}`);

  return asJpeg(
    new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#EEF1F6", fontFamily: FONT_STACK }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og
          <img src={photo} width={630} height={630} alt="" style={{ objectFit: "cover" }} />
        ) : (
          <div style={{ display: "flex", width: 630, height: 630, background: stall.accent }} />
        )}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 570, padding: "48px 52px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, minHeight: 64 }}>
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og
              <img src={logo} width={64} height={64} alt="" style={{ borderRadius: 18 }} />
            )}
            {shop && <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: INK }}>{shop}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {name && <div style={{ display: "flex", marginBottom: 22, fontSize: name.length > 30 ? 46 : 58, fontWeight: 800, lineHeight: 1.12, color: INK }}>{name}</div>}
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ display: "flex", fontSize: name ? 54 : 76, fontWeight: 800, color: INK }}>{price}</div>
              {!item.inStock && (
                <div style={{ display: "flex", padding: "6px 16px", borderRadius: 999, background: INK, color: "#fff", fontSize: 24 }}>Sold out</div>
              )}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", alignSelf: "flex-start", padding: "14px 26px", borderRadius: 999, background: WA, color: INK, fontSize: 28, fontWeight: 800 }}>
              Order on WhatsApp
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", fontSize: 22, color: MUTED }}>{url}</div>
              <Wordmark size={30} />
            </div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts(`${name}${shop}${price}${url}`) },
    ),
  );
}
