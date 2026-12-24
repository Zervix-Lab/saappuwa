import qrcode from "qrcode-generator";

/**
 * QR code as a crisp SVG (server-only; qrcode-generator ≈ 11 KB gz, no deps,
 * never shipped to the browser). Error correction "M" survives a smudged print.
 */
export function qrSvg(text: string, { margin = 4, dark = "#0B0D12", light = "#FFFFFF" } = {}): { svg: string; modules: number } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`;
  const size = n + margin * 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
  return { svg, modules: n };
}

export const svgDataUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
