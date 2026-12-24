"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { z } from "zod";
import { AuthzError, authorizeUser } from "@/lib/auth-guards";
import type { Actor } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { emailPaymentReceived } from "@/lib/notify";
import { notifyPaymentSubmitted } from "@/lib/telegram";
import { revalidateStallPages } from "@/lib/revalidate";
import { createItem, deleteItem, reorderItems, setStock, updateItem } from "@/lib/services/item";
import { choosePlan, submitPayment } from "@/lib/services/billing";
import { discardUploads } from "@/lib/services/uploads";
import { isLocale, localePath } from "@/lib/i18n/config";
import { checkSlug, createStall, getStallByOwner, updateStall, type ErrorCode, type Fail } from "@/lib/services/stall";
import { RESERVED_SLUGS } from "@/lib/slug";
import { itemSchema, objectIdSchema, paymentSchema, stallCreateSchema, stallUpdateSchema } from "@/lib/validation";

/**
 * Seller mutations. Every action: (1) requires a signed-in user, (2) validates
 * input with Zod on the server, (3) the service layer scopes every query to the
 * caller's own stall (ownerId) — never trust ids from the client.
 */

export type ActionResult<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | Fail;

/** Refresh the dashboard and the seller's cached public pages (+ any old slug after a link change). */
async function refresh(actor: Actor, ...oldSlugs: (string | undefined)[]) {
  revalidatePath("/[lang]/dashboard", "layout");
  const stall = await getStallByOwner(actor.id);
  revalidateStallPages(stall?.slug, ...oldSlugs);
}

/** Map the first Zod issue to a stable error code the UI can translate. */
function zodFail(error: z.ZodError, raw: unknown): Fail {
  const issue = error.issues[0];
  const field = issue?.path[0] !== undefined ? String(issue.path[0]) : undefined;
  let code: ErrorCode = "invalid";
  if (field === "whatsapp") code = "whatsapp_invalid";
  if (field === "city") code = "city_invalid";
  if (issue?.message === "date_invalid" || issue?.message === "reference_invalid") code = issue.message;
  if (field === "planId") code = "plan_invalid";
  if (field === "slug") {
    const s = (raw as { slug?: unknown })?.slug;
    code = typeof s === "string" && RESERVED_SLUGS.has(s.trim().toLowerCase()) ? "slug_reserved" : "slug_invalid";
  }
  return { ok: false, error: code, field };
}

/** Run `fn` as the signed-in user; auth failures become `unauthorized`. */
async function asUser<T>(fn: (actor: Actor) => Promise<T>): Promise<T | Fail> {
  try {
    return await fn(await authorizeUser());
  } catch (e) {
    if (e instanceof AuthzError) return { ok: false, error: "unauthorized" };
    console.error("[dashboard action]", e);
    return { ok: false, error: "generic" };
  }
}

/* ───────── Stall ───────── */

export async function checkSlugAction(raw: string): Promise<ActionResult<{ slug: string }>> {
  return asUser(async (actor) => {
    if (typeof raw !== "string" || raw.length > 60) return { ok: false, error: "slug_invalid" } as const;
    if (!(await rateLimit(`slug:${actor.id}`, 40, 60))) return { ok: false, error: "rate_limited" } as const;
    const r = await checkSlug(raw, actor.id);
    return r.ok ? { ok: true, data: { slug: r.slug } } : r;
  });
}

export async function createStallAction(input: unknown): Promise<ActionResult<{ slug: string }>> {
  return asUser(async (actor) => {
    const parsed = stallCreateSchema.safeParse(input);
    if (!parsed.success) return zodFail(parsed.error, input);
    if (!(await rateLimit(`stall-create:${actor.id}`, 10, 600))) return { ok: false, error: "rate_limited" } as const;
    const r = await createStall(actor, parsed.data);
    if (r.ok) await refresh(actor);
    return r;
  });
}

export async function updateStallAction(input: unknown): Promise<ActionResult<{ slug: string; slugChanged: boolean }>> {
  return asUser(async (actor) => {
    const parsed = stallUpdateSchema.safeParse(input);
    if (!parsed.success) return zodFail(parsed.error, input);
    const before = await getStallByOwner(actor.id);
    const r = await updateStall(actor, parsed.data);
    if (r.ok) await refresh(actor, before?.slug);
    return r;
  });
}

/* ───────── Items ───────── */

export async function createItemAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return asUser(async (actor) => {
    const parsed = itemSchema.safeParse(input);
    if (!parsed.success) return zodFail(parsed.error, input);
    const r = await createItem(actor, parsed.data);
    if (r.ok) await refresh(actor);
    return r;
  });
}

export async function updateItemAction(itemId: unknown, input: unknown): Promise<ActionResult> {
  return asUser(async (actor) => {
    const id = objectIdSchema.safeParse(itemId);
    if (!id.success) return { ok: false, error: "not_found" } as const;
    const parsed = itemSchema.safeParse(input);
    if (!parsed.success) return zodFail(parsed.error, input);
    const r = await updateItem(actor, id.data, parsed.data);
    if (r.ok) await refresh(actor);
    return r;
  });
}

export async function deleteItemAction(itemId: unknown): Promise<ActionResult> {
  return asUser(async (actor) => {
    const id = objectIdSchema.safeParse(itemId);
    if (!id.success) return { ok: false, error: "not_found" } as const;
    const r = await deleteItem(actor, id.data);
    if (r.ok) await refresh(actor);
    return r;
  });
}

export async function setStockAction(itemId: unknown, inStock: unknown): Promise<ActionResult> {
  return asUser(async (actor) => {
    const id = objectIdSchema.safeParse(itemId);
    if (!id.success || typeof inStock !== "boolean") return { ok: false, error: "invalid" } as const;
    const r = await setStock(actor, id.data, inStock);
    if (r.ok) await refresh(actor);
    return r;
  });
}

export async function reorderItemsAction(ids: unknown): Promise<ActionResult> {
  return asUser(async (actor) => {
    const parsed = objectIdSchema.array().max(500).safeParse(ids);
    if (!parsed.success) return { ok: false, error: "invalid" } as const;
    const r = await reorderItems(actor, parsed.data);
    if (r.ok) await refresh(actor);
    return r;
  });
}

/* ───────── Uploads ───────── */

/** Clean up photos uploaded in a form but removed before saving. */
export async function discardUploadsAction(publicIds: unknown): Promise<ActionResult> {
  return asUser(async (actor) => {
    if (!Array.isArray(publicIds) || publicIds.length > 10 || !publicIds.every((p) => typeof p === "string" && p.length <= 200))
      return { ok: false, error: "invalid" } as const;
    if (!(await rateLimit(`discard:${actor.id}`, 60, 600))) return { ok: false, error: "rate_limited" } as const;
    await discardUploads(actor, publicIds);
    return { ok: true } as const;
  });
}

/* ───────── Billing ───────── */

/**
 * "Go live" → choose a plan (form action, bound to lang + planId). A draft shop
 * becomes `pending_payment`; then the seller goes to the payment form.
 */
export async function choosePlanAction(lang: string, planId: string): Promise<void> {
  const l = isLocale(lang) ? lang : "en";
  const r = await asUser(async (actor) => {
    if (!objectIdSchema.safeParse(planId).success) return { ok: false, error: "plan_invalid" } as const;
    const res = await choosePlan(actor, planId);
    if (res.ok) revalidatePath("/[lang]/dashboard", "layout");
    return res;
  });
  if (!r.ok) redirect(localePath(l, `/dashboard/billing?error=${r.error}`));
  redirect(localePath(l, `/dashboard/billing/pay?plan=${planId}`));
}

export async function submitPaymentAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return asUser(async (actor) => {
    const parsed = paymentSchema.safeParse(input);
    if (!parsed.success) return zodFail(parsed.error, input);
    // Spec: rate-limit slip submissions (uploads are limited separately at signing).
    if (!(await rateLimit(`pay:${actor.id}`, 5, 3600))) return { ok: false, error: "rate_limited" } as const;
    const r = await submitPayment(actor, parsed.data);
    if (r.ok) {
      revalidatePath("/[lang]/dashboard", "layout");
      // Telegram alert to admins AFTER the response: never slows down or fails the seller's submit.
      const id = r.data.id;
      after(() => notifyPaymentSubmitted(id));
      // ...and the seller gets a "we received your slip" email (best effort, same reason)
      after(() => emailPaymentReceived(id));
    }
    return r;
  });
}
