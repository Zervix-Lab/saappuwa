import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Append-only record of every admin action. actorId is null for system/scripts. */
const AuditLogSchema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true, trim: true }, // e.g. "payment.approve"
    targetType: { type: String, required: true, trim: true }, // e.g. "Payment"
    targetId: { type: String, required: true },
    meta: { type: Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false, minimize: false },
);

AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

export type AuditLogDoc = InferSchemaType<typeof AuditLogSchema>;
export const AuditLog: Model<AuditLogDoc> = (models.AuditLog as Model<AuditLogDoc>) ?? model<AuditLogDoc>("AuditLog", AuditLogSchema);
