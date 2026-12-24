import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { ROLES } from "../lib/constants";

/**
 * Shares the "users" collection with the Auth.js MongoDB adapter. The adapter
 * inserts name/email/image/emailVerified; role defaults are applied in the
 * Auth.js `createUser` event (auth.ts) and treated as "seller" if missing.
 * Roles are NEVER set from client input, only by scripts/seed-admins.ts.
 */
const UserSchema = new Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    image: String,
    emailVerified: Date,
    role: { type: String, enum: ROLES, default: "seller", required: true },
    isSuperAdmin: { type: Boolean, default: false },
    phone: { type: String, trim: true }, // E.164 (+94…), from email/password sign-up
    /** Email/password accounts only (Google accounts have none). Never selected by default. */
    passwordHash: { type: String, select: false },
    /** Package picked on the sign-up form; the "Go live" button opens payment for it. */
    preferredPlanId: { type: Schema.Types.ObjectId, ref: "Plan" },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "users", versionKey: false },
);

UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ role: 1 });

export type UserDoc = InferSchemaType<typeof UserSchema>;
export const User: Model<UserDoc> = (models.User as Model<UserDoc>) ?? model<UserDoc>("User", UserSchema);
