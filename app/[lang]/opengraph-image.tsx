import { ImageResponse } from "next/og";
import { LOCALES } from "@/lib/i18n/config";

export const alt = "Saappuwa | Saappuwa, online. Shop links for Sri Lankan small businesses.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#0B0D12";
const MUTED = "#5B6270";

// One image per language, generated at build time (static), so no runtime cost.
// Text stays Latin: the image renderer's default font has no Sinhala glyphs.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default function OpengraphImage() {
  const rings = [0.35, 0.6, 0.85, 1.1];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          alignItems: "center",
          background: "radial-gradient(ellipse at 72% 45%, #FFFFFF 0%, #E9EDF2 45%, #CDD4DE 100%)",
          overflow: "hidden",
        }}
      >
        {rings.map((r) => (
          <div
            key={r}
            style={{
              position: "absolute",
              left: 860 - 260 * r,
              top: 315 - 325 * r,
              width: 520 * r,
              height: 650 * r,
              borderRadius: 120 * r,
              border: "3px solid #FFFFFF",
              boxShadow: "0 0 30px 6px rgba(255,255,255,0.9)",
            }}
          />
        ))}
        <div style={{ display: "flex", flexDirection: "column", padding: "0 80px", color: INK }}>
          <div style={{ display: "flex", fontSize: 112, fontWeight: 800, letterSpacing: -6, lineHeight: 1 }}>
            Saappuwa<span style={{ color: "#F5B700" }}>.</span>
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 60, fontWeight: 800, letterSpacing: -2 }}>
            Saappuwa, online. Simple.
          </div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 28, color: MUTED }}>
            Shop links for Sri Lankan small businesses · by Zervix Lab
          </div>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              marginTop: 36,
              padding: "16px 30px",
              background: INK,
              color: "#FFFFFF",
              borderRadius: 999,
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            saappuwa.com/kamala-cakes
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
