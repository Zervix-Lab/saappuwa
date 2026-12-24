import { connectDB, getMongoClient } from "../db";
import { hashPassword } from "../password";
import type { RegisterInput } from "../validation";
import { EmailOtp } from "@/models/EmailOtp";
import { Plan } from "@/models/Plan";
import { Stall } from "@/models/Stall";
import { User } from "@/models/User";

export type RegisterError = "email_taken" | "email_google" | "plan_invalid";

/**
 * Create an email/password seller account. The password is hashed (scrypt);
 * the chosen package is remembered so "Go live" opens payment for it.
 * An email that already belongs to a Google account is refused (sign in with
 * Google instead): no silent account merging.
 */
export async function registerAccount(input: RegisterInput): Promise<{ ok: true; id: string } | { ok: false; error: RegisterError }> {
  await connectDB();
  if (input.planId && !(await Plan.exists({ _id: input.planId, isActive: true }))) return { ok: false, error: "plan_invalid" };
  const existing = await User.findOne({ email: input.email }).select("+passwordHash").lean();
  if (existing) {
    if (!existing.passwordHash) return { ok: false, error: "email_google" };
    // A password account that never confirmed its email and has no shop proves nothing and holds nothing (a typo, or
    // someone else's email): let the new sign-up take it over. All its sessions die, so whoever registered before
    // can't be the one to finish confirming the code that now goes to the real owner.
    const abandoned = existing.role !== "admin" && !existing.emailVerified && !(await Stall.exists({ ownerId: existing._id }));
    if (!abandoned) return { ok: false, error: "email_taken" };
    await User.updateOne(
      { _id: existing._id },
      { $set: { name: input.name, phone: input.mobile, passwordHash: await hashPassword(input.password), ...(input.planId ? { preferredPlanId: input.planId } : {}) }, ...(input.planId ? {} : { $unset: { preferredPlanId: "" } }) },
    );
    await (await getMongoClient()).db().collection("sessions").deleteMany({ userId: existing._id });
    await EmailOtp.deleteMany({ email: input.email }); // a fresh code goes out right away
    return { ok: true, id: String(existing._id) };
  }
  try {
    const u = await User.create({
      name: input.name,
      email: input.email,
      phone: input.mobile,
      passwordHash: await hashPassword(input.password),
      role: "seller",
      isSuperAdmin: false,
      ...(input.planId ? { preferredPlanId: input.planId } : {}),
    });
    return { ok: true, id: String(u._id) };
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return { ok: false, error: "email_taken" }; // raced another sign-up
    throw e;
  }
}

/** Remember a package chosen before a Google sign-up (cookie → account), only if none is set yet. */
export async function rememberPreferredPlan(userId: string, planId: string | undefined | null) {
  if (!planId || !/^[a-f0-9]{24}$/.test(planId)) return;
  await connectDB();
  if (!(await Plan.exists({ _id: planId, isActive: true }))) return;
  await User.updateOne({ _id: userId, preferredPlanId: { $exists: false } }, { $set: { preferredPlanId: planId } });
}
