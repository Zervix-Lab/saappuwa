import mongoose, { Types } from "mongoose";
import { audit } from "../audit";
import { destroyAssets } from "../cloudinary";
import { CATEGORIES, GO_LIVE_HOURS, PAYMENT_METHODS } from "../constants";
import { connectDB } from "../db";
import type { Actor } from "../permissions";
import type { BankInput, PlanInput } from "../validation";
import { AuditLog } from "@/models/AuditLog";
import { Click } from "@/models/Click";
import { Item } from "@/models/Item";
import { Payment } from "@/models/Payment";
import { Plan } from "@/models/Plan";
import { Setting } from "@/models/Setting";
import { Stall } from "@/models/Stall";
import { User } from "@/models/User";

/**
 * Admin side. Every mutation here is called from a server action that has
 * already checked the permission (authorize("...")); each one writes an
 * AuditLog entry, inside the same transaction when it changes several docs.
 */

export type AdminError =
  | "not_found"
  | "already_reviewed"
  | "reason_required"
  | "stall_missing"
  | "already_suspended"
  | "not_suspended"
  | "confirm_mismatch"
  | "name_taken"
  | "plan_in_use"
  | "invalid";
export type AdminResult<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | { ok: false; error: AdminError };

/** Thrown inside a transaction to roll it back with a known error code. */
class Rollback extends Error {
  constructor(public code: AdminError) {
    super(code);
  }
}

const oid = (id: string) => (Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null);
const DAY = 864e5;

/* ───────── Overview ───────── */

export async function adminOverview() {
  await connectDB();
  const now = new Date();
  const weekAgo = Types.ObjectId.createFromTime(Math.floor((Date.now() - 7 * DAY) / 1000));
  const [pending, active, expiring, newSellers] = await Promise.all([
    Payment.countDocuments({ status: "pending" }),
    Stall.countDocuments({ status: "active" }),
    Stall.countDocuments({ status: "active", expiresAt: { $gte: now, $lte: new Date(Date.now() + 7 * DAY) } }),
    // ObjectIds carry their creation time: works for users created by the Auth.js adapter too.
    User.countDocuments({ _id: { $gte: weekAgo }, role: "seller" }),
  ]);
  return { pending, active, expiring, newSellers };
}

/* ───────── Payments ───────── */

export const PAYMENT_FILTERS = ["pending", "approved", "rejected", "all"] as const;
export type PaymentFilter = (typeof PAYMENT_FILTERS)[number];

/**
 * Numbers above the queue: payments waiting, how many have waited past the
 * promised GO_LIVE_HOURS, and what was approved in the last 7 days.
 */
export async function paymentSummary(now = Date.now()) {
  await connectDB();
  const [pending, overdue, week] = await Promise.all([
    Payment.countDocuments({ status: "pending" }),
    Payment.countDocuments({ status: "pending", createdAt: { $lte: new Date(now - GO_LIVE_HOURS * 36e5) } }),
    Payment.aggregate<{ n: number; sum: number }>([
      { $match: { status: "approved", reviewedAt: { $gte: new Date(now - 7 * DAY) } } },
      { $group: { _id: null, n: { $sum: 1 }, sum: { $sum: "$amountLKR" } } },
    ]),
  ]);
  return { pending, overdue, approvedWeek: { count: week[0]?.n ?? 0, amountLKR: week[0]?.sum ?? 0 } };
}

/** Queue: pending oldest-first (fair), processed newest-first. Duplicate references flagged. */
export const PAYMENT_SORTS = ["oldest", "newest", "amount_desc", "amount_asc"] as const;
export type PaymentOpts = {
  /** shop name / link, bank reference, or the sender's name */
  q?: string;
  method?: string;
  /** a plan id */
  plan?: string;
  /** YYYY-MM-DD, Sri Lankan days, on the date the slip was submitted */
  from?: string;
  to?: string;
  /** only payments that have waited longer than GO_LIVE_HOURS (implies pending) */
  overdue?: boolean;
  sort?: string;
};

export async function listPayments(filter: PaymentFilter, page = 1, perPage = 30, opts: PaymentOpts = {}) {
  await connectDB();
  const q: Record<string, unknown> = filter === "all" ? {} : { status: filter };
  const method = oneOf(opts.method, PAYMENT_METHODS);
  if (method) q.method = method;
  const plan = validId(opts.plan);
  if (plan) q.planId = plan;
  const created: { $gte?: Date; $lte?: Date } = {};
  const range = lkRange(opts.from, opts.to);
  if (range.gte) created.$gte = range.gte;
  if (range.lte) created.$lte = range.lte;
  if (opts.overdue) {
    // only a pending payment can be "overdue": on the Approved / Rejected tabs that leaves nothing
    q.status = filter === "all" || filter === "pending" ? "pending" : { $in: [] };
    const cutoff = new Date(Date.now() - GO_LIVE_HOURS * 36e5);
    created.$lte = created.$lte && created.$lte < cutoff ? created.$lte : cutoff;
  }
  if (created.$gte || created.$lte) q.createdAt = created;
  const term = (opts.q ?? "").trim().slice(0, 60);
  if (term) {
    const shops = await Stall.find({ $or: [{ name: new RegExp(escapeRe(term), "i") }, { slug: new RegExp(escapeRe(term.toLowerCase())) }] }, { _id: 1 }).limit(200).lean();
    q.$or = [{ stallId: { $in: shops.map((s) => s._id) } }, { reference: new RegExp(escapeRe(term.toUpperCase().replace(/\s+/g, ""))) }, { senderName: new RegExp(escapeRe(term), "i") }];
  }
  const sorts = { oldest: { createdAt: 1 }, newest: { createdAt: -1 }, amount_desc: { amountLKR: -1, _id: -1 }, amount_asc: { amountLKR: 1, _id: -1 } } as const;
  const chosen = oneOf(opts.sort, PAYMENT_SORTS);
  const sort = chosen ? sorts[chosen] : filter === "pending" ? { createdAt: 1 as const } : { createdAt: -1 as const };
  const [rows, total] = await Promise.all([
    Payment.find(q).sort(sort).skip((page - 1) * perPage).limit(perPage).lean(),
    Payment.countDocuments(q),
  ]);
  const [stalls, plans, reviewers, dupRefs] = await Promise.all([
    Stall.find({ _id: { $in: rows.map((r) => r.stallId) } }, { slug: 1, name: 1 }).lean(),
    Plan.find({ _id: { $in: rows.map((r) => r.planId) } }, { name: 1 }).lean(),
    User.find({ _id: { $in: rows.map((r) => r.reviewedBy).filter(Boolean) } }, { email: 1, name: 1 }).lean(),
    duplicateReferences(rows.map((r) => r.reference).filter((x): x is string => !!x)),
  ]);
  const S = new Map(stalls.map((s) => [String(s._id), s]));
  const P = new Map(plans.map((p) => [String(p._id), p.name]));
  const R = new Map(reviewers.map((u) => [String(u._id), u.name || u.email]));
  return {
    total,
    pages: Math.max(1, Math.ceil(total / perPage)),
    rows: rows.map((r) => ({
      id: String(r._id),
      createdAt: r.createdAt,
      status: r.status,
      amountLKR: r.amountLKR,
      reference: r.reference ?? null,
      senderName: r.senderName ?? "",
      method: r.method ?? null,
      shop: S.get(String(r.stallId)) ? { name: S.get(String(r.stallId))!.name, slug: S.get(String(r.stallId))!.slug, id: String(r.stallId) } : null,
      plan: P.get(String(r.planId)) ?? "—",
      reviewedBy: r.reviewedBy ? (R.get(String(r.reviewedBy)) ?? "—") : null,
      duplicate: !!r.reference && (dupRefs.get(r.reference) ?? 0) > 1,
    })),
  };
}

/** reference → how many payments (any status) use it. */
async function duplicateReferences(refs: string[]) {
  if (!refs.length) return new Map<string, number>();
  const g = await Payment.aggregate<{ _id: string; n: number }>([{ $match: { reference: { $in: refs } } }, { $group: { _id: "$reference", n: { $sum: 1 } } }]);
  return new Map(g.map((x) => [x._id, x.n]));
}

export async function getPaymentDetail(id: string) {
  const _id = oid(id);
  if (!_id) return null;
  await connectDB();
  const p = await Payment.findById(_id).lean();
  if (!p) return null;
  const [stall, plan, seller, reviewer, sameRef, history] = await Promise.all([
    Stall.findById(p.stallId, { slug: 1, name: 1, status: 1, expiresAt: 1, planId: 1, whatsapp: 1 }).lean(),
    Plan.findById(p.planId).lean(),
    User.findById(p.userId, { email: 1, name: 1 }).lean(),
    p.reviewedBy ? User.findById(p.reviewedBy, { email: 1, name: 1 }).lean() : null,
    p.reference ? Payment.find({ reference: p.reference, _id: { $ne: p._id } }, { status: 1, amountLKR: 1, createdAt: 1, stallId: 1 }).lean() : [],
    Payment.find({ stallId: p.stallId, _id: { $ne: p._id } }, { status: 1, amountLKR: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  const base = Math.max(Date.now(), stall?.expiresAt ? new Date(stall.expiresAt).getTime() : 0);
  return {
    id: String(p._id),
    status: p.status,
    amountLKR: p.amountLKR,
    reference: p.reference ?? null,
    senderName: p.senderName ?? "",
    method: p.method ?? null,
    paidAt: p.paidAt ?? null,
    createdAt: p.createdAt,
    reviewedAt: p.reviewedAt ?? null,
    rejectReason: p.rejectReason ?? null,
    reviewer: reviewer ? reviewer.name || reviewer.email : null,
    seller: seller ? { email: seller.email, name: seller.name ?? "" } : null,
    stall: stall ? { id: String(stall._id), slug: stall.slug, name: stall.name, status: stall.status, expiresAt: stall.expiresAt ?? null, whatsapp: stall.whatsapp ?? "" } : null,
    plan: plan ? { name: plan.name, priceLKR: plan.priceLKR, durationDays: plan.durationDays } : null,
    /** What approving would set expiresAt to (preview). */
    newExpiry: plan ? new Date(base + plan.durationDays * DAY) : null,
    priceChanged: !!plan && plan.priceLKR !== p.amountLKR,
    sameRef: sameRef.map((x) => ({ id: String(x._id), status: x.status, amountLKR: x.amountLKR, createdAt: x.createdAt, sameShop: String(x.stallId) === String(p.stallId) })),
    history: history.map((x) => ({ id: String(x._id), status: x.status, amountLKR: x.amountLKR, createdAt: x.createdAt })),
  };
}

/**
 * Approve in ONE transaction: payment approved (only if still pending, so two
 * admins can't double-approve), stall active, plan set, and
 * expiresAt = max(now, expiresAt) + plan.durationDays. Suspended shops stay
 * suspended (the paid time is still added).
 */
export async function approvePayment(actor: Actor, id: string): Promise<AdminResult<{ slug: string; expiresAt: Date }>> {
  const _id = oid(id);
  if (!_id) return { ok: false, error: "not_found" };
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let out: AdminResult<{ slug: string; expiresAt: Date }> = { ok: false, error: "not_found" };
    await session.withTransaction(async () => {
      const pay = await Payment.findOneAndUpdate(
        { _id, status: "pending" },
        { $set: { status: "approved", reviewedBy: actor.id, reviewedAt: new Date() } },
        { new: true, session },
      );
      if (!pay) {
        out = { ok: false, error: (await Payment.exists({ _id }).session(session)) ? "already_reviewed" : "not_found" };
        return; // nothing written
      }
      const [stall, plan] = await Promise.all([Stall.findById(pay.stallId).session(session), Plan.findById(pay.planId).session(session)]);
      if (!stall || !plan) throw new Rollback("stall_missing"); // undoes the payment update too
      const base = Math.max(Date.now(), stall.expiresAt ? stall.expiresAt.getTime() : 0);
      const expiresAt = new Date(base + plan.durationDays * DAY);
      stall.set({ status: stall.status === "suspended" ? "suspended" : "active", planId: plan._id, expiresAt });
      await stall.save({ session });
      await audit(
        actor,
        { action: "payment.approve", targetType: "Payment", targetId: id, meta: { stallId: String(stall._id), slug: stall.slug, amountLKR: pay.amountLKR, plan: plan.name, expiresAt } },
        session,
      );
      out = { ok: true, data: { slug: stall.slug, expiresAt } };
    });
    return out;
  } catch (e) {
    if (e instanceof Rollback) return { ok: false, error: e.code };
    throw e;
  } finally {
    await session.endSession();
  }
}

/** Reject with a reason. A shop waiting on this payment goes back to pending_payment; a live shop stays live. */
export async function rejectPayment(actor: Actor, id: string, reason: string): Promise<AdminResult<{ slug: string | null }>> {
  const _id = oid(id);
  if (!_id) return { ok: false, error: "not_found" };
  if (!reason.trim()) return { ok: false, error: "reason_required" };
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let out: AdminResult<{ slug: string | null }> = { ok: false, error: "not_found" };
    await session.withTransaction(async () => {
      const pay = await Payment.findOneAndUpdate(
        { _id, status: "pending" },
        { $set: { status: "rejected", rejectReason: reason.trim(), reviewedBy: actor.id, reviewedAt: new Date() } },
        { new: true, session },
      );
      if (!pay) {
        out = { ok: false, error: (await Payment.exists({ _id }).session(session)) ? "already_reviewed" : "not_found" };
        return;
      }
      const stall = await Stall.findOneAndUpdate(
        { _id: pay.stallId, status: "payment_submitted" },
        { $set: { status: "pending_payment" } },
        { new: true, session },
      );
      await audit(actor, { action: "payment.reject", targetType: "Payment", targetId: id, meta: { stallId: String(pay.stallId), reason: reason.trim(), amountLKR: pay.amountLKR } }, session);
      out = { ok: true, data: { slug: stall?.slug ?? null } };
    });
    return out;
  } finally {
    await session.endSession();
  }
}

/* ───────── Stalls ───────── */

export const STALL_FILTERS = ["all", "draft", "pending_payment", "payment_submitted", "active", "expired", "suspended"] as const;
export type StallFilter = (typeof STALL_FILTERS)[number];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ───────── List filters (shared by admins and the super admin) ───────── */

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** "2026-12-05" → that Sri Lankan day (UTC+05:30, no DST) as a Date range. Anything that isn't a date is ignored. */
export function lkRange(from?: string, to?: string): { gte?: Date; lte?: Date } {
  const r: { gte?: Date; lte?: Date } = {};
  if (from && DAY_RE.test(from)) {
    const d = new Date(`${from}T00:00:00+05:30`);
    if (!Number.isNaN(d.getTime())) r.gte = d;
  }
  if (to && DAY_RE.test(to)) {
    const d = new Date(`${to}T23:59:59.999+05:30`);
    if (!Number.isNaN(d.getTime())) r.lte = d;
  }
  return r;
}
const validId = (v?: string) => (v && Types.ObjectId.isValid(v) && /^[a-f0-9]{24}$/i.test(v) ? new Types.ObjectId(v) : null);
const oneOf = <T extends string>(v: string | undefined, allowed: readonly T[]): T | "" => (v && (allowed as readonly string[]).includes(v) ? (v as T) : "");

export const STALL_SORTS = ["newest", "oldest", "name", "expiry"] as const;
export const STALL_EXPIRY = ["7", "30", "past"] as const;
export type StallOpts = {
  category?: string;
  /** part of the city name */
  city?: string;
  /** a plan id */
  plan?: string;
  /** "7" / "30": paid time ends within that many days · "past": already ended */
  expiry?: string;
  /** YYYY-MM-DD, Sri Lankan days, on the date the shop was created */
  from?: string;
  to?: string;
  sort?: string;
};

export async function listStalls(filter: StallFilter, q: string, page = 1, perPage = 30, opts: StallOpts = {}) {
  await connectDB();
  const query: Record<string, unknown> = filter === "all" ? {} : { status: filter };
  const term = q.trim().slice(0, 60);
  if (term) {
    // name, link, or the owner's email
    const owners = await User.find({ email: new RegExp(escapeRe(term.toLowerCase())) }, { _id: 1 }).limit(200).lean();
    query.$or = [{ name: new RegExp(escapeRe(term), "i") }, { slug: new RegExp(escapeRe(term.toLowerCase())) }, { ownerId: { $in: owners.map((u) => u._id) } }];
  }
  const category = oneOf(opts.category, CATEGORIES);
  if (category) query.category = category;
  const city = (opts.city ?? "").trim().slice(0, 40);
  if (city) query.city = new RegExp(escapeRe(city), "i");
  const plan = validId(opts.plan);
  if (plan) query.planId = plan;
  const range = lkRange(opts.from, opts.to);
  if (range.gte || range.lte) query.createdAt = { ...(range.gte ? { $gte: range.gte } : {}), ...(range.lte ? { $lte: range.lte } : {}) };
  const expiry = oneOf(opts.expiry, STALL_EXPIRY);
  const now = new Date();
  if (expiry === "past") query.expiresAt = { $lt: now };
  else if (expiry) query.expiresAt = { $gte: now, $lte: new Date(now.getTime() + Number(expiry) * DAY) };
  const chosen = oneOf(opts.sort, STALL_SORTS) || "newest";
  if (chosen === "expiry" && !query.expiresAt) query.expiresAt = { $type: "date" }; // shops that never had paid time have no date to sort by
  const sorts = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, name: { name: 1 }, expiry: { expiresAt: 1, createdAt: -1 } } as const;
  const [rows, total] = await Promise.all([
    Stall.find(query, { slug: 1, name: 1, status: 1, expiresAt: 1, city: 1, ownerId: 1, createdAt: 1 }).sort(sorts[chosen]).skip((page - 1) * perPage).limit(perPage).lean(),
    Stall.countDocuments(query),
  ]);
  const owners = new Map((await User.find({ _id: { $in: rows.map((r) => r.ownerId) } }, { email: 1 }).lean()).map((u) => [String(u._id), u.email]));
  return {
    total,
    pages: Math.max(1, Math.ceil(total / perPage)),
    rows: rows.map((r) => ({ id: String(r._id), slug: r.slug, name: r.name, status: r.status, expiresAt: r.expiresAt ?? null, city: r.city ?? "", owner: owners.get(String(r.ownerId)) ?? "—" })),
  };
}

export async function getStallDetail(id: string) {
  const _id = oid(id);
  if (!_id) return null;
  await connectDB();
  const s = await Stall.findById(_id).lean();
  if (!s) return null;
  const [owner, plan, items, clicks30, payments, log] = await Promise.all([
    User.findById(s.ownerId, { email: 1, name: 1, role: 1 }).lean(),
    s.planId ? Plan.findById(s.planId, { name: 1 }).lean() : null,
    Item.countDocuments({ stallId: s._id }),
    Click.countDocuments({ stallId: s._id, createdAt: { $gte: new Date(Date.now() - 30 * DAY) } }),
    Payment.find({ stallId: s._id }, { status: 1, amountLKR: 1, createdAt: 1, reference: 1 }).sort({ createdAt: -1 }).limit(10).lean(),
    AuditLog.find({ targetType: "Stall", targetId: String(s._id) }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);
  return {
    id: String(s._id),
    slug: s.slug,
    name: s.name,
    bio: s.bio ?? "",
    city: s.city ?? "",
    category: s.category ?? "",
    whatsapp: s.whatsapp ?? "",
    status: s.status,
    expiresAt: s.expiresAt ?? null,
    suspendedReason: s.suspendedReason ?? null,
    createdAt: (s as { createdAt?: Date }).createdAt ?? null,
    owner: owner ? { id: String(owner._id), email: owner.email, name: owner.name ?? "", role: owner.role } : null,
    plan: plan?.name ?? null,
    items,
    clicks30,
    payments: payments.map((p) => ({ id: String(p._id), status: p.status, amountLKR: p.amountLKR, createdAt: p.createdAt, reference: p.reference ?? null })),
    log: log.map((l) => ({ id: String(l._id), action: l.action, createdAt: l.createdAt, meta: l.meta as Record<string, unknown> })),
  };
}

export async function suspendStall(actor: Actor, id: string, reason: string): Promise<AdminResult<{ slug: string }>> {
  const _id = oid(id);
  if (!_id) return { ok: false, error: "not_found" };
  if (!reason.trim()) return { ok: false, error: "reason_required" };
  await connectDB();
  const before = await Stall.findOneAndUpdate(
    { _id, status: { $ne: "suspended" } },
    { $set: { status: "suspended", suspendedReason: reason.trim() } },
    { new: false },
  ).lean();
  if (!before) return { ok: false, error: (await Stall.exists({ _id })) ? "already_suspended" : "not_found" };
  await audit(actor, { action: "stall.suspend", targetType: "Stall", targetId: id, meta: { slug: before.slug, reason: reason.trim(), previousStatus: before.status } });
  return { ok: true, data: { slug: before.slug } };
}

/** Back to whatever the shop's paperwork says: pending payment → payment_submitted, paid time left → active, else expired/draft. */
export async function unsuspendStall(actor: Actor, id: string): Promise<AdminResult<{ slug: string; status: string }>> {
  const _id = oid(id);
  if (!_id) return { ok: false, error: "not_found" };
  await connectDB();
  const s = await Stall.findById(_id).lean();
  if (!s) return { ok: false, error: "not_found" };
  if (s.status !== "suspended") return { ok: false, error: "not_suspended" };
  const pending = await Payment.exists({ stallId: _id, status: "pending" });
  const exp = s.expiresAt ? new Date(s.expiresAt).getTime() : 0;
  const status = pending ? "payment_submitted" : exp > Date.now() ? "active" : exp ? "expired" : "draft";
  const res = await Stall.updateOne({ _id, status: "suspended" }, { $set: { status }, $unset: { suspendedReason: 1 } });
  if (!res.modifiedCount) return { ok: false, error: "not_suspended" };
  await audit(actor, { action: "stall.unsuspend", targetType: "Stall", targetId: id, meta: { slug: s.slug, newStatus: status } });
  return { ok: true, data: { slug: s.slug, status } };
}

/**
 * Super admin: permanently delete a shop, its items, clicks and photos.
 * Payments and the audit log are kept (financial history). Requires typing the slug.
 */
export async function hardDeleteStall(actor: Actor, id: string, confirmSlug: string): Promise<AdminResult<{ slug: string }>> {
  const _id = oid(id);
  if (!_id) return { ok: false, error: "not_found" };
  await connectDB();
  const s = await Stall.findById(_id).lean();
  if (!s) return { ok: false, error: "not_found" };
  if (confirmSlug.trim().toLowerCase() !== s.slug) return { ok: false, error: "confirm_mismatch" };
  const items = await Item.find({ stallId: _id }, { images: 1 }).lean();
  const owner = await User.findById(s.ownerId, { email: 1 }).lean();
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Item.deleteMany({ stallId: _id }, { session });
      await Click.deleteMany({ stallId: _id }, { session });
      await Stall.deleteOne({ _id }, { session });
      await audit(
        actor,
        { action: "stall.delete", targetType: "Stall", targetId: id, meta: { slug: s.slug, name: s.name, owner: owner?.email ?? null, items: items.length } },
        session,
      );
    });
  } finally {
    await session.endSession();
  }
  // Photos go after the commit (Cloudinary isn't transactional; cleanup never throws).
  await destroyAssets([s.logoPublicId, s.coverPublicId, ...items.flatMap((i) => i.images)]);
  return { ok: true, data: { slug: s.slug } };
}

/* ───────── Users ───────── */

export const USER_ROLES = ["seller", "admin", "super"] as const;
export const USER_SORTS = ["newest", "oldest", "email", "name"] as const;
export type UserOpts = {
  /** "seller" · "admin" (not super) · "super" */
  role?: string;
  /** "yes" = email confirmed (Google accounts count: they have no password to confirm) · "no" = password account still waiting for its code */
  verified?: string;
  /** "google" · "password" */
  login?: string;
  /** "has" a shop · "none" yet */
  shop?: string;
  /** a plan id: users whose shop is on that package */
  plan?: string;
  /** the shop's status: draft, active, expired, … */
  shopStatus?: string;
  /** YYYY-MM-DD, Sri Lankan days, on the date the account was created */
  from?: string;
  to?: string;
  sort?: string;
};

export async function listUsers(q: string, page = 1, perPage = 30, opts: UserOpts = {}) {
  await connectDB();
  const term = q.trim().slice(0, 80);
  const and: Record<string, unknown>[] = [];
  if (term) and.push({ $or: [{ email: new RegExp(escapeRe(term.toLowerCase())) }, { name: new RegExp(escapeRe(term), "i") }] });
  const role = oneOf(opts.role, USER_ROLES);
  if (role === "seller") and.push({ role: { $ne: "admin" } });
  if (role === "admin") and.push({ role: "admin", isSuperAdmin: { $ne: true } });
  if (role === "super") and.push({ role: "admin", isSuperAdmin: true });
  const verified = oneOf(opts.verified, ["yes", "no"] as const);
  if (verified === "yes") and.push({ $or: [{ passwordHash: { $not: { $type: "string" } } }, { emailVerified: { $type: "date" } }] });
  if (verified === "no") and.push({ passwordHash: { $type: "string" }, emailVerified: { $not: { $type: "date" } } });
  const login = oneOf(opts.login, ["google", "password"] as const);
  if (login === "password") and.push({ passwordHash: { $type: "string" } });
  if (login === "google") {
    const ids = await mongoose.connection.db!.collection("accounts").distinct("userId", { provider: "google" });
    and.push({ _id: { $in: ids } });
  }
  const shop = oneOf(opts.shop, ["has", "none"] as const);
  if (shop) {
    const owners = await Stall.distinct("ownerId");
    and.push({ _id: shop === "has" ? { $in: owners } : { $nin: owners } });
  }
  // package / shop status live on the shop, so find the owners first
  const plan = validId(opts.plan);
  const shopStatus = oneOf(opts.shopStatus, STALL_FILTERS.filter((s) => s !== "all"));
  if (plan || shopStatus) {
    const owners = await Stall.distinct("ownerId", { ...(plan ? { planId: plan } : {}), ...(shopStatus ? { status: shopStatus } : {}) });
    and.push({ _id: { $in: owners } });
  }
  // ObjectIds carry their creation time (also for users the Auth.js adapter created)
  const range = lkRange(opts.from, opts.to);
  if (range.gte) and.push({ _id: { $gte: Types.ObjectId.createFromTime(Math.floor(range.gte.getTime() / 1000)) } });
  if (range.lte) and.push({ _id: { $lt: Types.ObjectId.createFromTime(Math.floor(range.lte.getTime() / 1000) + 1) } });
  const query = and.length ? { $and: and } : {};
  const sorts = { newest: { _id: -1 }, oldest: { _id: 1 }, email: { email: 1 }, name: { name: 1, _id: -1 } } as const;
  const [rows, total] = await Promise.all([
    User.find(query, { email: 1, name: 1, role: 1, isSuperAdmin: 1 }).sort(sorts[oneOf(opts.sort, USER_SORTS) || "newest"]).skip((page - 1) * perPage).limit(perPage).lean(),
    User.countDocuments(query),
  ]);
  const stalls = new Map((await Stall.find({ ownerId: { $in: rows.map((r) => r._id) } }, { slug: 1, status: 1, ownerId: 1 }).lean()).map((s) => [String(s.ownerId), s]));
  return {
    total,
    pages: Math.max(1, Math.ceil(total / perPage)),
    rows: rows.map((u) => {
      const s = stalls.get(String(u._id));
      return {
        id: String(u._id),
        email: u.email,
        name: u.name ?? "",
        role: u.role ?? "seller",
        isSuperAdmin: !!u.isSuperAdmin,
        joined: u._id.getTimestamp(),
        stall: s ? { id: String(s._id), slug: s.slug, status: s.status } : null,
      };
    }),
  };
}

export async function listAdmins() {
  await connectDB();
  const rows = await User.find({ role: "admin" }, { email: 1, name: 1, isSuperAdmin: 1 }).sort({ isSuperAdmin: -1, email: 1 }).lean();
  return rows.map((u) => ({ id: String(u._id), email: u.email, name: u.name ?? "", isSuperAdmin: !!u.isSuperAdmin }));
}

/* ───────── Plans (super admin) ───────── */

export async function listAllPlans() {
  await connectDB();
  const [plans, used] = await Promise.all([
    Plan.find().sort({ sort: 1, priceLKR: 1 }).lean(),
    Payment.aggregate<{ _id: Types.ObjectId; n: number }>([{ $group: { _id: "$planId", n: { $sum: 1 } } }]),
  ]);
  const U = new Map(used.map((u) => [String(u._id), u.n]));
  return plans.map((p) => ({
    id: String(p._id),
    name: p.name,
    priceLKR: p.priceLKR,
    durationDays: p.durationDays,
    maxItems: p.maxItems,
    features: [...(p.features ?? [])],
    isActive: p.isActive,
    sort: p.sort,
    payments: U.get(String(p._id)) ?? 0,
  }));
}

export async function savePlan(actor: Actor, id: string | null, input: PlanInput): Promise<AdminResult<{ id: string }>> {
  await connectDB();
  try {
    if (!id) {
      const p = await Plan.create(input);
      await audit(actor, { action: "plan.create", targetType: "Plan", targetId: String(p._id), meta: { ...input } });
      return { ok: true, data: { id: String(p._id) } };
    }
    const _id = oid(id);
    const before = _id ? await Plan.findById(_id).lean() : null;
    if (!before) return { ok: false, error: "not_found" };
    await Plan.updateOne({ _id }, { $set: input }, { runValidators: true });
    const changed = Object.fromEntries(
      Object.entries(input).filter(([k, v]) => JSON.stringify((before as Record<string, unknown>)[k]) !== JSON.stringify(v)).map(([k, v]) => [k, { from: (before as Record<string, unknown>)[k], to: v }]),
    );
    await audit(actor, { action: "plan.update", targetType: "Plan", targetId: id, meta: { name: input.name, changed } });
    return { ok: true, data: { id } };
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return { ok: false, error: "name_taken" };
    throw e;
  }
}

/** Only plans nobody has paid for / uses can be deleted; otherwise deactivate them. */
export async function deletePlan(actor: Actor, id: string): Promise<AdminResult> {
  const _id = oid(id);
  if (!_id) return { ok: false, error: "not_found" };
  await connectDB();
  if ((await Payment.exists({ planId: _id })) || (await Stall.exists({ planId: _id }))) return { ok: false, error: "plan_in_use" };
  const p = await Plan.findOneAndDelete({ _id }).lean();
  if (!p) return { ok: false, error: "not_found" };
  await audit(actor, { action: "plan.delete", targetType: "Plan", targetId: id, meta: { name: p.name, priceLKR: p.priceLKR } });
  return { ok: true };
}

/* ───────── Bank details (super admin) ───────── */

export async function saveBank(actor: Actor, input: BankInput): Promise<AdminResult> {
  await connectDB();
  const before = await Setting.findOne({ key: "bank" }).lean();
  await Setting.updateOne({ key: "bank" }, { $set: { value: input } }, { upsert: true });
  await audit(actor, { action: "bank.update", targetType: "Setting", targetId: "bank", meta: { from: before?.value ?? null, to: input } });
  return { ok: true };
}

/* ───────── Audit log (super admin) ───────── */

export type AuditOpts = {
  /** exact target type, e.g. "Payment", "Stall", "User" */
  target?: string;
  /** part of the actor's email, or "system" for scripts / the cron job */
  actor?: string;
  /** part of the target id */
  q?: string;
  /** YYYY-MM-DD, Sri Lankan days */
  from?: string;
  to?: string;
};

export async function listAudit(action: string, page = 1, perPage = 50, opts: AuditOpts = {}) {
  await connectDB();
  const query: Record<string, unknown> = action ? { action: new RegExp(`^${escapeRe(action)}`) } : {};
  const targets = ((await AuditLog.distinct("targetType")) as string[]).sort();
  if (opts.target && targets.includes(opts.target)) query.targetType = opts.target;
  const actor = (opts.actor ?? "").trim().slice(0, 80);
  if (actor.toLowerCase() === "system") query.actorId = null;
  else if (actor) {
    const who = await User.find({ email: new RegExp(escapeRe(actor.toLowerCase())) }, { _id: 1 }).limit(200).lean();
    query.actorId = { $in: who.map((u) => u._id) };
  }
  const idTerm = (opts.q ?? "").trim().slice(0, 40);
  if (idTerm) query.targetId = new RegExp(escapeRe(idTerm), "i");
  const range = lkRange(opts.from, opts.to);
  if (range.gte || range.lte) query.createdAt = { ...(range.gte ? { $gte: range.gte } : {}), ...(range.lte ? { $lte: range.lte } : {}) };
  const [rows, total, actions] = await Promise.all([
    AuditLog.find(query).sort({ createdAt: -1 }).skip((page - 1) * perPage).limit(perPage).lean(),
    AuditLog.countDocuments(query),
    AuditLog.distinct("action"),
  ]);
  const actors = new Map((await User.find({ _id: { $in: rows.map((r) => r.actorId).filter(Boolean) } }, { email: 1 }).lean()).map((u) => [String(u._id), u.email]));
  return {
    total,
    pages: Math.max(1, Math.ceil(total / perPage)),
    actions: (actions as string[]).sort(),
    targets,
    rows: rows.map((r) => ({
      id: String(r._id),
      createdAt: r.createdAt,
      actor: r.actorId ? (actors.get(String(r.actorId)) ?? String(r.actorId)) : "system/script",
      action: r.action,
      targetType: r.targetType,
      targetId: r.targetId,
      meta: r.meta as Record<string, unknown>,
    })),
  };
}
