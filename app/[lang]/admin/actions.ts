"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { AuthzError, authorize } from "@/lib/auth-guards";
import { emailPaymentDecision } from "@/lib/notify";
import type { Actor, Permission } from "@/lib/permissions";
import { revalidateStallPages } from "@/lib/revalidate";
import {
  approvePayment,
  deletePlan,
  hardDeleteStall,
  rejectPayment,
  saveBank,
  savePlan,
  suspendStall,
  unsuspendStall,
  type AdminError,
} from "@/lib/services/admin";
import { bankSchema, objectIdSchema, planSchema, reasonSchema } from "@/lib/validation";

/**
 * Admin mutations. Every action starts with authorize(<permission>) on the
 * server (hiding buttons is not security), validates with Zod, and the
 * service writes an AuditLog entry.
 */

export type AdminActionResult<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | { ok: false; error: AdminError | "unauthorized" | "generic" };

async function as<T>(permission: Permission, fn: (actor: Actor) => Promise<T>): Promise<T | { ok: false; error: "unauthorized" | "generic" }> {
  try {
    return await fn(await authorize(permission));
  } catch (e) {
    if (e instanceof AuthzError) return { ok: false, error: "unauthorized" };
    console.error("[admin action]", e);
    return { ok: false, error: "generic" };
  }
}

const refreshAdmin = () => revalidatePath("/[lang]/admin", "layout");
const bad = { ok: false, error: "invalid" } as const;

/* Payments: admin */

export async function approvePaymentAction(id: unknown): Promise<AdminActionResult> {
  return as("reviewPayment", async (actor) => {
    if (!objectIdSchema.safeParse(id).success) return bad;
    const r = await approvePayment(actor, id as string);
    if (!r.ok) return r;
    revalidateStallPages(r.data.slug); // shop goes live for buyers right away
    after(() => emailPaymentDecision(id as string)); // "you're live until …" (best effort)
    refreshAdmin();
    return { ok: true } as const;
  });
}

export async function rejectPaymentAction(id: unknown, reason: unknown): Promise<AdminActionResult> {
  return as("reviewPayment", async (actor) => {
    if (!objectIdSchema.safeParse(id).success) return bad;
    const why = reasonSchema.safeParse(reason);
    if (!why.success) return { ok: false, error: "reason_required" } as const;
    const r = await rejectPayment(actor, id as string, why.data);
    if (!r.ok) return r;
    after(() => emailPaymentDecision(id as string)); // the reason, and where to try again (best effort)
    refreshAdmin();
    return { ok: true } as const;
  });
}

/* Stalls: admin (suspend) / super admin (delete) */

export async function suspendStallAction(id: unknown, reason: unknown): Promise<AdminActionResult> {
  return as("suspendStall", async (actor) => {
    if (!objectIdSchema.safeParse(id).success) return bad;
    const why = reasonSchema.safeParse(reason);
    if (!why.success) return { ok: false, error: "reason_required" } as const;
    const r = await suspendStall(actor, id as string, why.data);
    if (!r.ok) return r;
    revalidateStallPages(r.data.slug); // closed for buyers immediately
    refreshAdmin();
    return { ok: true } as const;
  });
}

export async function unsuspendStallAction(id: unknown): Promise<AdminActionResult> {
  return as("suspendStall", async (actor) => {
    if (!objectIdSchema.safeParse(id).success) return bad;
    const r = await unsuspendStall(actor, id as string);
    if (!r.ok) return r;
    revalidateStallPages(r.data.slug);
    refreshAdmin();
    return { ok: true } as const;
  });
}

export async function deleteStallAction(id: unknown, confirmSlug: unknown): Promise<AdminActionResult> {
  return as("hardDelete", async (actor) => {
    if (!objectIdSchema.safeParse(id).success || typeof confirmSlug !== "string") return bad;
    const r = await hardDeleteStall(actor, id as string, confirmSlug);
    if (!r.ok) return r;
    revalidateStallPages(r.data.slug);
    refreshAdmin();
    return { ok: true } as const;
  });
}

/* Plans + bank: super admin */

export async function savePlanAction(id: unknown, input: unknown): Promise<AdminActionResult<{ id: string }>> {
  return as("editPlans", async (actor) => {
    if (id !== null && !objectIdSchema.safeParse(id).success) return bad;
    const parsed = planSchema.safeParse(input);
    if (!parsed.success) return bad;
    const r = await savePlan(actor, id as string | null, parsed.data);
    if (r.ok) {
      refreshAdmin();
      revalidatePath("/[lang]/dashboard", "layout"); // sellers' plan lists / item limits
    }
    return r;
  });
}

export async function deletePlanAction(id: unknown): Promise<AdminActionResult> {
  return as("editPlans", async (actor) => {
    if (!objectIdSchema.safeParse(id).success) return bad;
    const r = await deletePlan(actor, id as string);
    if (r.ok) refreshAdmin();
    return r;
  });
}

export async function saveBankAction(input: unknown): Promise<AdminActionResult> {
  return as("editBank", async (actor) => {
    const parsed = bankSchema.safeParse(input);
    if (!parsed.success) return bad;
    const r = await saveBank(actor, parsed.data);
    if (r.ok) refreshAdmin();
    return r;
  });
}
