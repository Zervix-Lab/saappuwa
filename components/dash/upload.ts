"use client";

/**
 * Browser → Cloudinary signed direct upload (files never touch our server).
 * Photos are shrunk on the phone first (≤1600px JPEG), so uploads on mobile
 * data are ~200–400KB instead of 3–8MB camera originals.
 */

export type UploadKind = "logo" | "cover" | "item" | "slip";
export class UploadError extends Error {
  constructor(public code: "not_configured" | "rate_limited" | "unauthorized" | "too_big" | "failed") {
    super(code);
  }
}

const MAX_SIDE = 1600;

async function shrink(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file; // HEIC etc.: let Cloudinary convert
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1_000_000) {
      bmp.close();
      return file;
    }
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // PNG transparency → white, not black, in JPEG
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    canvas.width = canvas.height = 0; // free GPU/bitmap memory on low-end phones
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

const MAX_BYTES = 10 * 1024 * 1024; // Cloudinary's per-image limit on the free plan

type Signed = {
  folder: string;
  timestamp: number;
  allowed_formats: string;
  transformation?: string;
  type?: string;
  signature: string;
  apiKey: string;
  cloudName: string;
};

/** Upload one image; resolves to its Cloudinary public_id. */
export async function uploadImage(file: File, kind: UploadKind, onProgress?: (pct: number) => void): Promise<string> {
  const res = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind }),
  });
  if (res.status === 503) throw new UploadError("not_configured");
  if (res.status === 429) throw new UploadError("rate_limited");
  if (res.status === 401) throw new UploadError("unauthorized");
  if (!res.ok) throw new UploadError("failed");
  const s = (await res.json()) as Signed;
  const blob = await shrink(file);
  if (blob.size > MAX_BYTES) throw new UploadError("too_big");

  const form = new FormData();
  form.append("file", blob, blob === file ? file.name : `${file.name.replace(/\.\w+$/, "")}.jpg`);
  form.append("api_key", s.apiKey);
  form.append("timestamp", String(s.timestamp));
  form.append("folder", s.folder);
  form.append("allowed_formats", s.allowed_formats);
  if (s.transformation) form.append("transformation", s.transformation);
  if (s.type) form.append("type", s.type);
  form.append("signature", s.signature);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as { public_id?: string };
        if (xhr.status >= 200 && xhr.status < 300 && body.public_id) resolve(body.public_id);
        else reject(new UploadError("failed"));
      } catch {
        reject(new UploadError("failed"));
      }
    };
    xhr.onerror = () => reject(new UploadError("failed"));
    xhr.send(form);
  });
}
