import { Types } from "mongoose";
import { connectDB } from "../db";
import { destroyAssets, isOwnedPublicId } from "../cloudinary";
import type { Actor } from "../permissions";
import { slugify } from "../slug";
import type { ItemInput } from "../validation";
import { Item } from "@/models/Item";
import { Plan } from "@/models/Plan";
import { Stall } from "@/models/Stall";
import type { Result } from "./stall";

const DEFAULT_DRAFT_LIMIT = 25;

/** Item cap: the stall's plan, or (before a plan is chosen) the smallest active plan. */
export async function itemLimitFor(stall: { planId?: unknown }): Promise<number> {
  await connectDB();
  if (stall.planId) {
    const plan = await Plan.findById(stall.planId).lean();
    if (plan) return plan.maxItems;
  }
  const smallest = await Plan.findOne({ isActive: true }).sort({ maxItems: 1 }).lean();
  return smallest?.maxItems ?? DEFAULT_DRAFT_LIMIT;
}

async function ownStall(actor: Actor) {
  await connectDB();
  return Stall.findOne({ ownerId: actor.id }).lean();
}

/** Unique-per-stall slug from the item name ("ribbon-cake", "ribbon-cake-2", …). */
async function uniqueItemSlug(stallId: Types.ObjectId, name: string, exceptId?: string) {
  const base = slugify(name).slice(0, 26).replace(/-+$/, "") || "item";
  const padded = base.length >= 3 ? base : `${base}-item`;
  const taken = new Set(
    (await Item.find({ stallId, slug: new RegExp(`^${padded}(-\\d+)?$`), ...(exceptId ? { _id: { $ne: exceptId } } : {}) }, { slug: 1 }).lean()).map(
      (i) => i.slug,
    ),
  );
  if (!taken.has(padded)) return padded;
  for (let n = 2; n < 1000; n++) if (!taken.has(`${padded}-${n}`)) return `${padded}-${n}`;
  return `${padded}-${Date.now().toString(36)}`;
}

const toAttrs = (attrs: ItemInput["attrs"]) => Object.fromEntries(attrs.map(({ k, v }) => [k, v]));

export async function listItems(actor: Actor) {
  const stall = await ownStall(actor);
  if (!stall) return null;
  const items = await Item.find({ stallId: stall._id }).sort({ sort: 1, createdAt: 1 }).lean();
  return { stall, items, limit: await itemLimitFor(stall) };
}

export async function getOwnItem(actor: Actor, itemId: string) {
  const stall = await ownStall(actor);
  if (!stall || !Types.ObjectId.isValid(itemId)) return null;
  return Item.findOne({ _id: itemId, stallId: stall._id }).lean();
}

export async function createItem(actor: Actor, input: ItemInput): Promise<Result<{ id: string }>> {
  const stall = await ownStall(actor);
  if (!stall) return { ok: false, error: "no_stall" };
  if (input.images.some((id) => !isOwnedPublicId(id, actor.id, "item"))) return { ok: false, error: "image_not_owned" };
  const [count, limit] = await Promise.all([Item.countDocuments({ stallId: stall._id }), itemLimitFor(stall)]);
  if (count >= limit) return { ok: false, error: "limit_reached" };
  const last = await Item.findOne({ stallId: stall._id }).sort({ sort: -1 }).lean();
  const item = await Item.create({
    stallId: stall._id,
    slug: await uniqueItemSlug(stall._id, input.name),
    name: input.name,
    price: input.price,
    description: input.description,
    images: input.images,
    inStock: input.inStock,
    attrs: toAttrs(input.attrs),
    sort: (last?.sort ?? -1) + 1,
  });
  return { ok: true, data: { id: String(item._id) } };
}

export async function updateItem(actor: Actor, itemId: string, input: ItemInput): Promise<Result> {
  const stall = await ownStall(actor);
  if (!stall) return { ok: false, error: "no_stall" };
  const item = Types.ObjectId.isValid(itemId) ? await Item.findOne({ _id: itemId, stallId: stall._id }) : null;
  if (!item) return { ok: false, error: "not_found" };
  const kept = new Set(item.images);
  if (input.images.some((id) => !kept.has(id) && !isOwnedPublicId(id, actor.id, "item"))) return { ok: false, error: "image_not_owned" };
  const removed = item.images.filter((id) => !input.images.includes(id));
  if (item.name !== input.name) item.slug = await uniqueItemSlug(stall._id, input.name, itemId);
  item.set({
    name: input.name,
    price: input.price,
    description: input.description,
    images: input.images,
    inStock: input.inStock,
    attrs: toAttrs(input.attrs),
  });
  await item.save();
  await destroyAssets(removed);
  return { ok: true };
}

export async function deleteItem(actor: Actor, itemId: string): Promise<Result> {
  const stall = await ownStall(actor);
  if (!stall) return { ok: false, error: "no_stall" };
  const item = Types.ObjectId.isValid(itemId) ? await Item.findOneAndDelete({ _id: itemId, stallId: stall._id }).lean() : null;
  if (!item) return { ok: false, error: "not_found" };
  await destroyAssets(item.images);
  return { ok: true };
}

export async function setStock(actor: Actor, itemId: string, inStock: boolean): Promise<Result> {
  const stall = await ownStall(actor);
  if (!stall) return { ok: false, error: "no_stall" };
  const res = Types.ObjectId.isValid(itemId) ? await Item.updateOne({ _id: itemId, stallId: stall._id }, { $set: { inStock } }) : null;
  return res?.matchedCount ? { ok: true } : { ok: false, error: "not_found" };
}

/** Save a new order. `ids` must be exactly this stall's items. */
export async function reorderItems(actor: Actor, ids: string[]): Promise<Result> {
  const stall = await ownStall(actor);
  if (!stall) return { ok: false, error: "no_stall" };
  const own = (await Item.find({ stallId: stall._id }, { _id: 1 }).lean()).map((i) => String(i._id));
  if (ids.length !== own.length || new Set(ids).size !== ids.length || !ids.every((id) => own.includes(id)))
    return { ok: false, error: "invalid" };
  await Item.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id, stallId: stall._id }, update: { $set: { sort: i } } } })));
  return { ok: true };
}
