import mongoose, { Types } from "mongoose";
import { isOwnedPublicId } from "../cloudinary";
import { connectDB } from "../db";
import type { Actor } from "../permissions";
import type { PaymentInput } from "../validation";
import { Payment } from "@/models/Payment";
import { Plan } from "@/models/Plan";
import { Setting, type BankDetails } from "@/models/Setting";
import { Stall } from "@/models/Stall";
import type { Result } from "./stall";

/**
 * Seller side of billing: plans, bank details, "go live" and payment
 * submission. Approval/rejection (admins) arrives in Phase 5 and must flip
 * payment + stall in one transaction; see the lifecycle in README.
 */

export type PublicPlan = { id: string; name: string; priceLKR: number; durationDays: number; maxItems: number; features: string[] };

const toPlan = (p: { _id: Types.ObjectId; name: string; priceLKR: number; durationDays: number; maxItems: number; features?: string[] | null }): PublicPlan => ({
  id: String(p._id),
  name: p.name,
  priceLKR: p.priceLKR,
  durationDays: p.durationDays,
  maxItems: p.maxItems,
  features: [...(p.features ?? [])],
});

export async function listPlans(): Promise<PublicPlan[]> {
  await connectDB();
  const rows = await Plan.find({ isActive: true }).sort({ sort: 1, priceLKR: 1 }).lean();
  return rows.map(toPlan);
}

export async function getActivePlan(planId: string): Promise<PublicPlan | null> {
  if (!Types.ObjectId.isValid(planId)) return null;
  await connectDB();
  const p = await Plan.findOne({ _id: planId, isActive: true }).lean();
  return p ? toPlan(p) : null;
}

/** Savings vs the shortest plan, per day ("Save 24%"), or 0. */
export function savingsPct(plan: PublicPlan, plans: PublicPlan[]): number {
  const base = [...plans].sort((a, b) => a.durationDays - b.durationDays)[0];
  if (!base || base.id === plan.id || base.priceLKR === 0) return 0;
  const pct = Math.round((1 - plan.priceLKR / plan.durationDays / (base.priceLKR / base.durationDays)) * 100);
  return pct > 0 ? pct : 0;
}

/** Bank account sellers transfer to (set by the super admin). Null until configured. */
export async function getBank(): Promise<BankDetails | null> {
  await connectDB();
  const s = await Setting.findOne({ key: "bank" }).lean();
  const v = s?.value as Partial<BankDetails> | undefined;
  return v?.bankName && v.accountName && v.accountNumber ? { bankName: v.bankName, branch: v.branch ?? "", accountName: v.accountName, accountNumber: v.accountNumber } : null;
}

export type PaymentRow = {
  id: string;
  createdAt: Date;
  planName: string;
  planDays: number;
  amountLKR: number;
  reference: string | null;
  method: "online_transfer" | "bank_deposit" | null;
  status: "pending" | "approved" | "rejected";
  rejectReason: string | null;
};

/** Everything the billing page needs, scoped to the caller's stall. */
export async function getBillingState(actor: Actor) {
  await connectDB();
  const stall = await Stall.findOne({ ownerId: actor.id }, { slug: 1, status: 1, planId: 1, expiresAt: 1, suspendedReason: 1 }).lean();
  if (!stall) return null;
  const [plan, payments] = await Promise.all([
    stall.planId ? Plan.findById(stall.planId).lean() : null,
    Payment.find({ stallId: stall._id }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  const planInfo = new Map(
    (await Plan.find({ _id: { $in: [...new Set(payments.map((p) => String(p.planId)))] } }, { name: 1, durationDays: 1 }).lean()).map((p) => [
      String(p._id),
      { name: p.name, days: p.durationDays },
    ]),
  );
  const rows: PaymentRow[] = payments.map((p) => ({
    id: String(p._id),
    createdAt: p.createdAt,
    planName: planInfo.get(String(p.planId))?.name ?? "—",
    planDays: planInfo.get(String(p.planId))?.days ?? 0,
    amountLKR: p.amountLKR,
    reference: p.reference ?? null,
    method: p.method ?? null,
    status: p.status,
    rejectReason: p.rejectReason ?? null,
  }));
  return {
    stall: { slug: stall.slug, status: stall.status, expiresAt: stall.expiresAt ?? null },
    plan: plan ? toPlan(plan) : null,
    payments: rows,
    pending: rows.find((r) => r.status === "pending") ?? null,
    // Show the reason only while the seller still has to act on it.
    rejected: stall.status === "pending_payment" && rows[0]?.status === "rejected" ? rows[0] : null,
  };
}

/** "Go live" step 1: a draft shop now waits for payment. Other states are unchanged. */
export async function choosePlan(actor: Actor, planId: string): Promise<Result> {
  if (!(await getActivePlan(planId))) return { ok: false, error: "plan_invalid" };
  const stall = await Stall.findOne({ ownerId: actor.id }, { status: 1 }).lean();
  if (!stall) return { ok: false, error: "no_stall" };
  if (stall.status === "suspended") return { ok: false, error: "suspended" };
  if (stall.status === "draft") await Stall.updateOne({ _id: stall._id, status: "draft" }, { $set: { status: "pending_payment" } });
  return { ok: true };
}

const isDup = (e: unknown, index: string) =>
  typeof e === "object" && e !== null && (e as { code?: number }).code === 11000 && JSON.stringify(e).includes(index);

/**
 * Submit a bank-transfer payment. Amount always comes from the plan (never the
 * client). One pending payment per stall (unique index). A live shop stays
 * live while a renewal is reviewed; otherwise it becomes `payment_submitted`.
 */
export async function submitPayment(actor: Actor, input: PaymentInput): Promise<Result<{ id: string }>> {
  await connectDB();
  const [stall, plan, bank] = await Promise.all([
    Stall.findOne({ ownerId: actor.id }, { status: 1 }).lean(),
    getActivePlan(input.planId),
    getBank(),
  ]);
  if (!stall) return { ok: false, error: "no_stall" };
  if (stall.status === "suspended") return { ok: false, error: "suspended" };
  if (!plan) return { ok: false, error: "plan_invalid" };
  if (!bank) return { ok: false, error: "bank_missing" };
  if (!isOwnedPublicId(input.slipPublicId, actor.id, "slip")) return { ok: false, error: "image_not_owned" };
  if (await Payment.exists({ stallId: stall._id, status: "pending" })) return { ok: false, error: "payment_pending" };
  // Checked here too (not only by the unique index), so it holds even before `npm run db:indexes`.
  if (input.reference && (await Payment.exists({ reference: input.reference, status: { $in: ["pending", "approved"] } })))
    return { ok: false, error: "reference_used", field: "reference" };

  const session = await mongoose.startSession();
  try {
    let id = "";
    await session.withTransaction(async () => {
      const [p] = await Payment.create(
        [
          {
            stallId: stall._id,
            userId: actor.id,
            planId: plan.id,
            amountLKR: plan.priceLKR,
            slipPublicId: input.slipPublicId,
            ...(input.reference ? { reference: input.reference } : {}),
            senderName: input.senderName,
            method: input.method,
            paidAt: input.paidAt,
            status: "pending",
          },
        ],
        { session },
      );
      id = String(p._id);
      await Stall.updateOne(
        { _id: stall._id, status: { $in: ["draft", "pending_payment", "expired"] } },
        { $set: { status: "payment_submitted" } },
        { session },
      );
    });
    return { ok: true, data: { id } };
  } catch (e) {
    if (isDup(e, "one_pending_per_stall")) return { ok: false, error: "payment_pending" };
    if (isDup(e, "reference")) return { ok: false, error: "reference_used", field: "reference" };
    throw e;
  } finally {
    await session.endSession();
  }
}
