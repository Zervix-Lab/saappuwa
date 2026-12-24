import { audit } from "../audit";
import { cloudinaryConfigured, deleteAssetsBulk, listAssets, type AssetType } from "../cloudinary";
import { connectDB } from "../db";
import { Item } from "@/models/Item";
import { Payment } from "@/models/Payment";
import { Setting } from "@/models/Setting";
import { Stall } from "@/models/Stall";

/**
 * Nightly orphan-upload cleanup (called by /api/cron/expire).
 *
 * Deletes Cloudinary images under `saappuwa/u/` that no shop, item or payment
 * references, e.g. photos a seller uploaded and then abandoned the form, or a
 * slip they never submitted. Safety rules:
 *  - only our user folders (prefix), only files older than GRACE_HOURS, so a
 *    form someone is filling in right now is never touched;
 *  - references are checked against the database right before deleting;
 *  - any Cloudinary or database error aborts that pass with NOTHING deleted;
 *  - bounded work per night (MAX_PAGES × 500 files scanned per type); the scan
 *    position is saved, so the next night continues where this one stopped.
 */

export const CLEANUP_PREFIX = "saappuwa/u/";
export const GRACE_HOURS = 24;
const MAX_PAGES = 4;
const STATE_KEY = "cloudinaryCleanup";
const TYPES: AssetType[] = ["upload", "authenticated"]; // shop photos, private payment slips

type State = Partial<Record<AssetType, string | null>>;

/** public_ids (from `ids`) still referenced anywhere in the database. */
async function referenced(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const [stalls, items, payments] = await Promise.all([
    Stall.find({ $or: [{ logoPublicId: { $in: ids } }, { coverPublicId: { $in: ids } }] }, { logoPublicId: 1, coverPublicId: 1 }).lean(),
    Item.find({ images: { $in: ids } }, { images: 1 }).lean(),
    Payment.find({ slipPublicId: { $in: ids } }, { slipPublicId: 1 }).lean(),
  ]);
  return new Set<string>([
    ...stalls.flatMap((s) => [s.logoPublicId, s.coverPublicId].filter((v): v is string => !!v)),
    ...items.flatMap((i) => i.images),
    ...payments.map((p) => p.slipPublicId),
  ]);
}

export type CleanupReport = {
  skipped?: "not_configured";
  dryRun: boolean;
  scanned: number;
  orphans: number;
  deleted: number;
  sample: string[];
  errors: string[];
  wrapped: Partial<Record<AssetType, boolean>>;
};

export async function cleanupOrphanUploads({ dryRun = false, now = Date.now() }: { dryRun?: boolean; now?: number } = {}): Promise<CleanupReport> {
  const report: CleanupReport = { dryRun, scanned: 0, orphans: 0, deleted: 0, sample: [], errors: [], wrapped: {} };
  if (!cloudinaryConfigured()) return { ...report, skipped: "not_configured" };
  await connectDB();
  const cutoff = now - GRACE_HOURS * 3600e3;
  const state = ((await Setting.findOne({ key: STATE_KEY }).lean())?.value ?? {}) as State;
  const next: State = { ...state };

  for (const type of TYPES) {
    try {
      let cursor = state[type] ?? null;
      const orphans: string[] = [];
      for (let page = 0; page < MAX_PAGES; page++) {
        let listed;
        try {
          listed = await listAssets(type, CLEANUP_PREFIX, cursor);
        } catch (e) {
          if (!cursor) throw e;
          cursor = null; // a saved cursor can go stale: restart from the beginning once
          listed = await listAssets(type, CLEANUP_PREFIX, null);
        }
        report.scanned += listed.resources.length;
        const old = listed.resources
          .filter((r) => r.public_id.startsWith(CLEANUP_PREFIX) && Date.parse(r.created_at) < cutoff)
          .map((r) => r.public_id);
        const used = await referenced(old);
        orphans.push(...old.filter((id) => !used.has(id)));
        cursor = listed.next;
        if (!cursor) {
          report.wrapped[type] = true; // reached the end: next night starts over
          break;
        }
      }
      // Re-check right before deleting (a save could have happened during the scan).
      const stillUsed = await referenced(orphans);
      const toDelete = orphans.filter((id) => !stillUsed.has(id));
      report.orphans += toDelete.length;
      report.sample.push(...toDelete.slice(0, 20 - report.sample.length).map((id) => `${type}:${id}`));
      if (!dryRun && toDelete.length) report.deleted += await deleteAssetsBulk(toDelete, type);
      next[type] = cursor;
    } catch (e) {
      // Nothing is deleted for this type; the scan position stays where it was.
      report.errors.push(`${type}: ${e instanceof Error ? e.message : String(e)}`);
      next[type] = state[type] ?? null;
    }
  }

  if (!dryRun) {
    await Setting.updateOne({ key: STATE_KEY }, { $set: { value: next } }, { upsert: true });
    if (report.deleted || report.errors.length)
      await audit(null, {
        action: "uploads.cleanup",
        targetType: "Cloudinary",
        targetId: "cron",
        meta: { scanned: report.scanned, deleted: report.deleted, sample: report.sample, errors: report.errors },
      });
  }
  return report;
}
