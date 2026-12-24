import { cityName } from "../cities";
import { connectDB } from "../db";
import { destroyAssets, isOwnedPublicId } from "../cloudinary";
import type { Actor } from "../permissions";
import { RESERVED_SLUGS, slugSchema } from "../slug";
import type { StallCreateInput, StallUpdateInput } from "../validation";
import { Stall } from "@/models/Stall";

export type Fail<C extends string = ErrorCode> = { ok: false; error: C; field?: string };
export type Result<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | Fail;

export type ErrorCode =
  | "invalid"
  | "slug_invalid"
  | "slug_reserved"
  | "slug_taken"
  | "whatsapp_invalid"
  | "city_invalid"
  | "already_has_stall"
  | "no_stall"
  | "not_found"
  | "limit_reached"
  | "image_not_owned"
  | "rate_limited"
  | "unauthorized"
  | "plan_invalid"
  | "payment_pending"
  | "reference_used"
  | "reference_invalid"
  | "date_invalid"
  | "bank_missing"
  | "suspended"
  | "generic";

/** The validated town key → both stored fields (key for filters, English name for display/search). */
const cityFields = (key: string) => ({ cityKey: key, city: cityName(key, "en") });

const isDupKey = (e: unknown, field: string) =>
  typeof e === "object" && e !== null && (e as { code?: number }).code === 11000 &&
  JSON.stringify((e as { keyPattern?: object }).keyPattern ?? {}).includes(field);

export async function getStallByOwner(ownerId: string) {
  await connectDB();
  return Stall.findOne({ ownerId }).lean();
}

/** Live availability check. `exceptOwnerId` lets a seller keep their current slug. */
export async function checkSlug(raw: string, exceptOwnerId?: string): Promise<{ ok: true; slug: string } | Fail> {
  const lower = raw.trim().toLowerCase();
  if (RESERVED_SLUGS.has(lower)) return { ok: false, error: "slug_reserved" };
  const parsed = slugSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "slug_invalid" };
  await connectDB();
  const taken = await Stall.exists({ slug: parsed.data, ...(exceptOwnerId ? { ownerId: { $ne: exceptOwnerId } } : {}) });
  return taken ? { ok: false, error: "slug_taken" } : { ok: true, slug: parsed.data };
}

export async function createStall(actor: Actor, input: StallCreateInput): Promise<Result<{ slug: string }>> {
  await connectDB();
  if (input.logoPublicId && !isOwnedPublicId(input.logoPublicId, actor.id, "logo")) return { ok: false, error: "image_not_owned" };
  if (input.coverPublicId && !isOwnedPublicId(input.coverPublicId, actor.id, "cover")) return { ok: false, error: "image_not_owned" };
  if (await Stall.exists({ ownerId: actor.id })) return { ok: false, error: "already_has_stall" };
  try {
    await Stall.create({ ...input, ...cityFields(input.city), ownerId: actor.id, status: "draft" });
    return { ok: true, data: { slug: input.slug } };
  } catch (e) {
    if (isDupKey(e, "ownerId")) return { ok: false, error: "already_has_stall" };
    if (isDupKey(e, "slug")) return { ok: false, error: "slug_taken", field: "slug" };
    throw e;
  }
}

export async function updateStall(actor: Actor, input: StallUpdateInput): Promise<Result<{ slug: string; slugChanged: boolean }>> {
  await connectDB();
  const stall = await Stall.findOne({ ownerId: actor.id });
  if (!stall) return { ok: false, error: "no_stall" };
  for (const [id, kind] of [[input.logoPublicId, "logo"], [input.coverPublicId, "cover"]] as const) {
    if (id && id !== stall.logoPublicId && id !== stall.coverPublicId && !isOwnedPublicId(id, actor.id, kind))
      return { ok: false, error: "image_not_owned" };
  }
  const replaced = [
    stall.logoPublicId && stall.logoPublicId !== input.logoPublicId ? stall.logoPublicId : null,
    stall.coverPublicId && stall.coverPublicId !== input.coverPublicId ? stall.coverPublicId : null,
  ];
  const slugChanged = stall.slug !== input.slug;
  stall.set({
    name: input.name,
    slug: input.slug,
    bio: input.bio,
    whatsapp: input.whatsapp,
    category: input.category,
    ...cityFields(input.city),
    theme: { accent: input.accent },
    logoPublicId: input.logoPublicId ?? undefined,
    coverPublicId: input.coverPublicId ?? undefined,
  });
  try {
    await stall.save();
  } catch (e) {
    if (isDupKey(e, "slug")) return { ok: false, error: "slug_taken", field: "slug" };
    throw e;
  }
  await destroyAssets(replaced);
  return { ok: true, data: { slug: stall.slug, slugChanged } };
}
