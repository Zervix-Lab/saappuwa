/**
 * Cloudinary delivery URLs (client- and server-safe, zero dependencies).
 * f_auto,q_auto = best format/quality per browser; sized per use.
 */
/** `eco`: q_auto:eco for big photos (cover, gallery): noticeably fewer bytes on mobile data. */
type Opts = { w: number; h?: number; crop?: "fill" | "limit" | "pad"; gravity?: "auto" | "center"; eco?: boolean };

export function cldUrl(publicId: string, { w, h, crop = "fill", gravity = "auto", eco = false }: Opts): string {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const t = ["f_auto", eco ? "q_auto:eco" : "q_auto", `c_${crop}`, crop === "fill" ? `g_${gravity}` : "", `w_${w}`, h ? `h_${h}` : ""]
    .filter(Boolean)
    .join(",");
  return `https://res.cloudinary.com/${cloud}/image/upload/${t}/${publicId}`;
}

/** 1x/2x srcset for a fixed-size slot. */
export function cldSrcSet(publicId: string, opts: Opts): string {
  const two = { ...opts, w: opts.w * 2, h: opts.h ? opts.h * 2 : undefined };
  return `${cldUrl(publicId, opts)} 1x, ${cldUrl(publicId, two)} 2x`;
}

/** Width-descriptor srcset for fluid slots (item grid, gallery). `ratio` = h/w. */
export function cldSrcSetW(publicId: string, widths: number[], ratio = 1, eco = false): string {
  return widths.map((w) => `${cldUrl(publicId, { w, h: Math.round(w * ratio), eco })} ${w}w`).join(", ");
}

/** JPEG for server-side consumers that can't negotiate formats (share images). */
export function cldJpg(publicId: string, w: number, h: number): string {
  return cldUrl(publicId, { w, h }).replace("/f_auto,", "/f_jpg,");
}
