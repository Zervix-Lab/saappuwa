import { Schema, model, models, type Model } from "mongoose";

/** Fixed-window counters for rate limiting (works across serverless instances). */
export type RateLimitDoc = { key: string; count: number; expiresAt: Date };

const RateLimitSchema = new Schema<RateLimitDoc>(
  {
    key: { type: String, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

RateLimitSchema.index({ key: 1 }, { unique: true });
RateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // auto-clean old windows

export const RateLimit: Model<RateLimitDoc> = (models.RateLimit as Model<RateLimitDoc>) ?? model<RateLimitDoc>("RateLimit", RateLimitSchema);
