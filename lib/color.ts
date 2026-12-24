/** Ink or white text, whichever reads better on `hex` (WCAG relative luminance). */
export function readableOn(hex: string): "#0B0D12" | "#FFFFFF" {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#0B0D12";
  const n = parseInt(m[1], 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  // contrast vs white = 1.05/(L+.05); vs ink (L≈0.004) = (L+.05)/0.054
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.054 ? "#FFFFFF" : "#0B0D12";
}
