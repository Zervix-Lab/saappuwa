import { createHash } from "crypto";

/**
 * Minimal server-side Cloudinary helpers (no SDK): request signing for direct
 * browser uploads, and asset deletion. Files never pass through Next.js.
 * https://cloudinary.com/documentation/authentication_signatures
 */

/** `slip` = bank payment slip: private ("authenticated") asset, admins view it via signed URLs. */
export type UploadKind = "logo" | "cover" | "item" | "slip";

/** API host (overridable for tests / proxies). Delivery URLs always use res.cloudinary.com. */
const API = () => (process.env.CLOUDINARY_API_BASE || "https://api.cloudinary.com").replace(/\/+$/, "");

export const cloudinaryConfigured = () =>
  !!(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** SHA-1 of the alphabetically sorted params (excluding file/api_key/resource_type) + API secret. */
export function signParams(params: Record<string, string | number>, secret = process.env.CLOUDINARY_API_SECRET ?? ""): string {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] != null && !["file", "api_key", "resource_type", "cloud_name"].includes(k))
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + secret).digest("hex");
}

/** Every user uploads into their own folder; server actions only accept ids from it. */
export const userFolder = (userId: string, kind: UploadKind) => `saappuwa/u/${userId}/${kind}`;

/** True if `publicId` was uploaded by this user (prevents attaching someone else's assets). */
export function isOwnedPublicId(publicId: string, userId: string, kind?: UploadKind): boolean {
  const prefix = kind ? `${userFolder(userId, kind)}/` : `saappuwa/u/${userId}/`;
  return publicId.startsWith(prefix) && /^[\w\-/]+$/.test(publicId) && !publicId.includes("..");
}

/**
 * Signed upload params for the browser. Shop images are capped to 1600px on
 * Cloudinary's side too. Slips are private (`type: authenticated`), may be a
 * PDF e-receipt, and are kept as-is (evidence: never transformed).
 */
export function uploadSignature(userId: string, kind: UploadKind) {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = userFolder(userId, kind);
  const params: Record<string, string | number> =
    kind === "slip"
      ? { folder, timestamp, type: "authenticated", allowed_formats: "jpg,jpeg,png,webp,heic,heif,pdf" }
      : { folder, timestamp, allowed_formats: "jpg,jpeg,png,webp,heic,heif", transformation: "c_limit,w_1600,h_1600" };
  return {
    ...params,
    signature: signParams(params),
    apiKey: process.env.CLOUDINARY_API_KEY ?? "",
    cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "",
  };
}

/** Delete assets that were replaced/removed. Never throws (cleanup must not break saves). */
export async function destroyAssets(publicIds: (string | null | undefined)[], type: "upload" | "authenticated" = "upload") {
  if (!cloudinaryConfigured()) return;
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  await Promise.all(
    publicIds.filter((id): id is string => !!id).map(async (public_id) => {
      try {
        const timestamp = Math.floor(Date.now() / 1000);
        const body = new URLSearchParams({
          public_id,
          type,
          timestamp: String(timestamp),
          api_key: process.env.CLOUDINARY_API_KEY!,
          signature: signParams({ public_id, timestamp, type }),
        });
        await fetch(`${API()}/v1_1/${cloud}/image/destroy`, { method: "POST", body, signal: AbortSignal.timeout(8000) });
      } catch (err) {
        console.error("cloudinary destroy failed", public_id, err);
      }
    }),
  );
}

/** Format of a stored asset (slips can be jpg/png/pdf…; we only store the public_id). Admin API, server-only. */
export async function assetFormat(publicId: string, type: "upload" | "authenticated" = "authenticated"): Promise<string | null> {
  if (!cloudinaryConfigured()) return null;
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const auth = Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString("base64");
  try {
    const res = await fetch(`${API()}/v1_1/${cloud}/resources/image/${type}/${publicId.split("/").map(encodeURIComponent).join("/")}`, {
      headers: { authorization: `Basic ${auth}` },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { format?: string };
    return body.format && /^[a-z0-9]{2,5}$/i.test(body.format) ? body.format : null;
  } catch {
    return null;
  }
}

/**
 * Short-lived signed download URL for a private ("authenticated") asset:
 * payment slips, admins only. Expires after `ttlSec` (default 5 minutes).
 */
export function privateDownloadUrl(publicId: string, format: string, ttlSec = 300, now = Math.floor(Date.now() / 1000)): string {
  const params: Record<string, string | number> = {
    public_id: publicId,
    format,
    type: "authenticated",
    timestamp: now,
    expires_at: now + ttlSec,
  };
  const q = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    signature: signParams(params),
    api_key: process.env.CLOUDINARY_API_KEY ?? "",
  });
  return `${API()}/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/download?${q}`;
}

/* ───────── Admin API: listing + bulk delete (orphan cleanup cron) ───────── */

export type AssetType = "upload" | "authenticated";
export type ListedAsset = { public_id: string; created_at: string };

const adminAuth = () => `Basic ${Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString("base64")}`;

/** One page of image assets under `prefix`, oldest first. Throws on API errors (callers must not guess). */
export async function listAssets(type: AssetType, prefix: string, cursor?: string | null, max = 500): Promise<{ resources: ListedAsset[]; next: string | null }> {
  const q = new URLSearchParams({ prefix, max_results: String(max), direction: "asc" });
  if (cursor) q.set("next_cursor", cursor);
  const res = await fetch(`${API()}/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/resources/image/${type}?${q}`, {
    headers: { authorization: adminAuth() },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`cloudinary list ${type} failed: ${res.status}`);
  const body = (await res.json()) as { resources?: ListedAsset[]; next_cursor?: string };
  return { resources: body.resources ?? [], next: body.next_cursor ?? null };
}

/** Bulk delete (Admin API, 100 ids per call). Returns how many Cloudinary reports as deleted. */
export async function deleteAssetsBulk(publicIds: string[], type: AssetType): Promise<number> {
  let deleted = 0;
  for (let i = 0; i < publicIds.length; i += 100) {
    const q = new URLSearchParams();
    for (const id of publicIds.slice(i, i + 100)) q.append("public_ids[]", id);
    const res = await fetch(`${API()}/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/resources/image/${type}?${q}`, {
      method: "DELETE",
      headers: { authorization: adminAuth() },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`cloudinary delete ${type} failed: ${res.status}`);
    const body = (await res.json()) as { deleted?: Record<string, string> };
    deleted += Object.values(body.deleted ?? {}).filter((v) => v === "deleted").length;
  }
  return deleted;
}
