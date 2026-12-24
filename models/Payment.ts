import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "../lib/constants";

const PaymentSchema = new Schema(
  {
    stallId: { type: Schema.Types.ObjectId, ref: "Stall", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    amountLKR: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: "Whole rupees only" } },
    /** Cloudinary public_id uploaded with type "authenticated" (admins only, via signed URLs). */
    slipPublicId: { type: String, required: true },
    /** Bank reference number. Unique among pending/approved payments (partial index below). */
    reference: { type: String, trim: true, maxlength: 60 },
    senderName: { type: String, trim: true, maxlength: 80 },
    /** Online transfer or bank deposit (older payments have none). */
    method: { type: String, enum: PAYMENT_METHODS },
    paidAt: Date,
    status: { type: String, enum: PAYMENT_STATUSES, default: "pending", required: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    rejectReason: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true, versionKey: false },
);

// Bank reference unique among pending/approved payments. A REJECTED payment
// doesn't block it: e.g. a blurry slip gets rejected and the seller resubmits
// the same transfer. (Admins see a duplicate-reference warning in Phase 5.)
PaymentSchema.index(
  { reference: 1 },
  {
    unique: true,
    partialFilterExpression: { reference: { $type: "string" }, status: { $in: ["pending", "approved"] } },
    name: "reference_unique_active",
  },
);
PaymentSchema.index({ status: 1, createdAt: 1 }); // admin queue: pending first, oldest first
// At most ONE pending payment per stall (race-safe: a double-tap can't create two).
PaymentSchema.index({ stallId: 1 }, { unique: true, partialFilterExpression: { status: "pending" }, name: "one_pending_per_stall" });
PaymentSchema.index({ stallId: 1, createdAt: -1 }); // seller billing history

export type PaymentDoc = InferSchemaType<typeof PaymentSchema>;
export const Payment: Model<PaymentDoc> = (models.Payment as Model<PaymentDoc>) ?? model<PaymentDoc>("Payment", PaymentSchema);
