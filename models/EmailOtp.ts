import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * One-time email codes: "verify" (prove you own the sign-up email) and
 * "reset" (forgot password). Only a hash of the code is stored. One live code
 * per email + purpose; expired codes are removed by a TTL index.
 *
 * `devCode` (the plain code) is written ONLY in local development when no email
 * provider is configured, so you can read it in the database. It is never set
 * in production (see lib/otp.ts).
 */
const EmailOtpSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: ["verify", "reset"], required: true },
    codeHash: { type: String, required: true },
    devCode: { type: String },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    lastSentAt: { type: Date, required: true },
  },
  { versionKey: false },
);

EmailOtpSchema.index({ email: 1, purpose: 1 }, { unique: true });
EmailOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type EmailOtpDoc = InferSchemaType<typeof EmailOtpSchema>;
export const EmailOtp: Model<EmailOtpDoc> = (models.EmailOtp as Model<EmailOtpDoc>) ?? model<EmailOtpDoc>("EmailOtp", EmailOtpSchema);
