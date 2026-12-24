import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { getActor } from "@/lib/auth-guards";
import { readableOn } from "@/lib/color";
import { connectDB } from "@/lib/db";
import { INK, latinOnly, MUTED, ogFonts, WA, Wordmark } from "@/lib/og";
import { qrSvg, svgDataUrl } from "@/lib/qr";
import { absoluteUrl, displayUrl } from "@/lib/site";
import { Stall } from "@/models/Stall";

/**
 * The signed-in seller's printable QR poster (1080×1350 PNG): shop name, QR
 * to saappuwa.com/<slug>, "Scan to order on WhatsApp". `?download=1` saves it.
 * Text is English/Latin only (the image renderer can't shape Sinhala).
 */
export async function GET(req: Request) {
  const actor = await getActor();
  if (!actor?.verified) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await connectDB();
  const stall = await Stall.findOne({ ownerId: actor.id }, { slug: 1, name: 1, theme: 1 }).lean();
  if (!stall) return NextResponse.json({ error: "no_stall" }, { status: 404 });

  const url = absoluteUrl(`/${stall.slug}`);
  const { svg } = qrSvg(url);
  const name = latinOnly(stall.name).slice(0, 40);
  const accent = stall.theme?.accent ?? "#F5B700";
  const shown = displayUrl(`/${stall.slug}`);

  const png = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", background: "#FFFFFF", fontFamily: "Inter, sans-serif" }}>
        <div style={{ display: "flex", width: "100%", height: 28, background: accent }} />
        <div style={{ display: "flex", marginTop: 56 }}>
          <Wordmark size={44} />
        </div>
        {name && <div style={{ display: "flex", marginTop: 34, maxWidth: 940, textAlign: "center", fontSize: name.length > 22 ? 64 : 80, fontWeight: 800, lineHeight: 1.05, color: INK }}>{name}</div>}
        <div style={{ display: "flex", marginTop: 18, fontSize: 38, color: MUTED }}>Scan to order on WhatsApp</div>
        <div style={{ display: "flex", marginTop: 40, padding: 18, borderRadius: 36, border: `6px solid ${INK}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by next/og */}
          <img src={svgDataUrl(svg)} width={640} height={640} alt="" />
        </div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 46, fontWeight: 800, color: INK }}>{shown}</div>
        <div style={{ display: "flex", marginTop: 26, padding: "12px 30px", borderRadius: 999, background: WA, color: readableOn(WA), fontSize: 30, fontWeight: 800 }}>
          Order on WhatsApp
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts: await ogFonts(`${name}Scan to order on WhatsApp${shown}`) },
  );

  const download = new URL(req.url).searchParams.get("download") === "1";
  return new Response(png.body, {
    headers: {
      "content-type": "image/png",
      "cache-control": "private, no-store",
      ...(download ? { "content-disposition": `attachment; filename="saappuwa-${stall.slug}-qr.png"` } : {}),
    },
  });
}
