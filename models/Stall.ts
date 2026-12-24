import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { CATEGORIES, STALL_STATUSES, WHATSAPP_E164 } from "../lib/constants";
import { RESERVED_SLUGS, SLUG_RE } from "../lib/slug";

const StallSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (s: string) => SLUG_RE.test(s) && !s.includes("--") && !RESERVED_SLUGS.has(s),
        message: "Invalid or reserved slug",
      },
    },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    bio: { type: String, trim: true, maxlength: 300, default: "" },
    logoPublicId: String,
    coverPublicId: String,
    whatsapp: { type: String, match: WHATSAPP_E164 },
    /** English display name (kept for old records, admin search and share images). */
    city: { type: String, trim: true, maxlength: 40 },
    /** Stable town key from lib/cities.ts ("kandy"): what /explore filters on. */
    cityKey: { type: String, trim: true, maxlength: 40 },
    category: { type: String, enum: CATEGORIES },
    theme: { accent: { type: String, default: "#F5B700", match: /^#[0-9a-fA-F]{6}$/ } },
    status: { type: String, enum: STALL_STATUSES, default: "draft", required: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan" },
    expiresAt: Date,
    /** When we emailed the owner that this expiry closed the shop (see lib/services/expiry.ts). Older than expiresAt = not yet emailed for the current expiry. */
    expiryEmailAt: Date,
    /** The expiresAt value we last sent the "closes soon" reminder for (a renewal changes expiresAt, so next month gets its own). */
    reminderForExpiry: Date,
    suspendedReason: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true, versionKey: false },
);

StallSchema.index({ ownerId: 1 }, { unique: true }); // one stall per user (for now)
StallSchema.index({ slug: 1 }, { unique: true });
StallSchema.index({ status: 1, category: 1, cityKey: 1 }); // /explore filters (equality on the town key)
StallSchema.index({ status: 1, expiresAt: 1 }); // expiry cron + "expiring soon"

export type StallDoc = InferSchemaType<typeof StallSchema>;
export const Stall: Model<StallDoc> = (models.Stall as Model<StallDoc>) ?? model<StallDoc>("Stall", StallSchema);
