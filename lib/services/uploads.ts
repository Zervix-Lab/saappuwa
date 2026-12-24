import { connectDB } from "../db";
import { destroyAssets, isOwnedPublicId } from "../cloudinary";
import type { Actor } from "../permissions";
import { Item } from "@/models/Item";
import { Payment } from "@/models/Payment";
import { Stall } from "@/models/Stall";

/**
 * Delete freshly uploaded images the seller removed before saving.
 * Only the caller's own uploads, and only if nothing references them yet.
 */
export async function discardUploads(actor: Actor, publicIds: string[]): Promise<number> {
  const own = [...new Set(publicIds)].filter((id) => isOwnedPublicId(id, actor.id));
  if (!own.length) return 0;
  await connectDB();
  const [stalls, items, payments] = await Promise.all([
    Stall.find({ $or: [{ logoPublicId: { $in: own } }, { coverPublicId: { $in: own } }] }, { logoPublicId: 1, coverPublicId: 1 }).lean(),
    Item.find({ images: { $in: own } }, { images: 1 }).lean(),
    Payment.find({ slipPublicId: { $in: own } }, { slipPublicId: 1 }).lean(),
  ]);
  const used = new Set<string>([
    ...stalls.flatMap((s) => [s.logoPublicId, s.coverPublicId].filter((v): v is string => !!v)),
    ...items.flatMap((i) => i.images),
    ...payments.map((p) => p.slipPublicId),
  ]);
  const orphans = own.filter((id) => !used.has(id));
  const isSlip = (id: string) => isOwnedPublicId(id, actor.id, "slip");
  await Promise.all([destroyAssets(orphans.filter((id) => !isSlip(id))), destroyAssets(orphans.filter(isSlip), "authenticated")]);
  return orphans.length;
}
