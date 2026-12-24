"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { headers } from "next/headers";
import { signIn } from "@/auth";
import { getActor, safeCallback } from "@/lib/auth-guards";
import { connectDB, getMongoClient } from "@/lib/db";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { checkOtp, sendOtp } from "@/lib/otp";
import { hashPassword } from "@/lib/password";
import { isWeakPassword } from "@/lib/password-policy";
import { rateLimit } from "@/lib/rate-limit";
import { RateLimit } from "@/models/RateLimit";
import { User } from "@/models/User";

/**
 * Email codes: confirm a new account's email, and reset a forgotten password.
 * Responses never reveal whether an email has an account.
 */

const L = (l: unknown): Locale => (typeof l === "string" && isLocale(l) ? l : "en");
const cleanEmail = (e: unknown) => (typeof e === "string" ? e.trim().toLowerCase().slice(0, 254) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function visitor() {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim();
  return createHash("sha256").update(`${ip}|${process.env.AUTH_SECRET ?? ""}`).digest("base64url").slice(0, 16);
}

export type OtpActionResult = { ok: true; retryIn?: number } | { ok: false; error: "invalid" | "expired" | "too_many" | "cooldown" | "send_failed" | "rate_limited" | "password" | "password_weak" | "email" | "unauthorized"; retryIn?: number };

/* ───────── Confirm email (after email/password sign-up) ───────── */

export async function resendVerifyCodeAction(lang: string): Promise<OtpActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "unauthorized" };
  if (actor.verified) return { ok: true };
  if (!(await rateLimit(`otp-verify-send:${actor.id}`, 6, 3600))) return { ok: false, error: "rate_limited" };
  await connectDB();
  const me = await User.findById(actor.id, { email: 1 }).lean();
  if (!me?.email) return { ok: false, error: "unauthorized" };
  const r = await sendOtp(me.email, "verify", L(lang));
  return r.ok ? { ok: true, retryIn: 60 } : r;
}

export async function verifyEmailAction(lang: string, code: unknown, next: unknown): Promise<OtpActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "unauthorized" };
  const l = L(lang);
  const dest = safeCallback(typeof next === "string" ? next : undefined, localePath(l, "/dashboard/onboarding"));
  if (actor.verified) redirect(dest);
  await connectDB();
  const me = await User.findById(actor.id, { email: 1 }).lean();
  if (!me?.email) return { ok: false, error: "unauthorized" };
  const r = await checkOtp(me.email, "verify", typeof code === "string" ? code : "");
  if (!r.ok) return r;
  await User.updateOne({ _id: actor.id }, { $set: { emailVerified: new Date() } });
  redirect(dest); // sessions read the user each request: verified immediately
}

/* ───────── Forgot password ───────── */

/** Always answers "sent" for a valid email (no account enumeration); the email goes out after the response. */
export async function requestResetAction(lang: string, rawEmail: unknown): Promise<OtpActionResult> {
  const email = cleanEmail(rawEmail);
  if (!EMAIL_RE.test(email)) return { ok: false, error: "email" };
  const [okIp, okEmail] = await Promise.all([rateLimit(`otp-reset-ip:${await visitor()}`, 10, 3600), rateLimit(`otp-reset:${email}`, 5, 3600)]);
  if (!okIp || !okEmail) return { ok: false, error: "rate_limited" };
  const l = L(lang);
  after(async () => {
    await connectDB();
    const user = await User.findOne({ email }).select("+passwordHash").lean();
    if (user?.passwordHash) await sendOtp(email, "reset", l); // Google-only accounts have no password to reset
    else if (process.env.NODE_ENV !== "production") {
      // The page answers "sent" either way (no account enumeration); in local dev, say why nothing was saved.
      console.log(`[reset:dev] ${email}: ${user ? "this is a Google account (no password), so no code was created" : "no account uses this email, so no code was created"}`);
    }
  });
  return { ok: true, retryIn: 60 };
}

export async function resetPasswordAction(lang: string, rawEmail: unknown, code: unknown, password: unknown): Promise<OtpActionResult> {
  const email = cleanEmail(rawEmail);
  const l = L(lang);
  if (typeof password !== "string" || password.length < 8 || password.length > 128) return { ok: false, error: "password" };
  if (isWeakPassword(password, email)) return { ok: false, error: "password_weak" };
  if (!(await rateLimit(`otp-reset-check:${await visitor()}`, 30, 3600))) return { ok: false, error: "rate_limited" };
  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash").lean();
  if (!user?.passwordHash) return { ok: false, error: "invalid" }; // same answer as a wrong code
  const r = await checkOtp(email, "reset", typeof code === "string" ? code : "");
  if (!r.ok) return r;
  await User.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(password), emailVerified: user.emailVerified ?? new Date() } });
  // Sign out everywhere (a stolen session dies with the old password) and lift any login lockout.
  await (await getMongoClient()).db().collection("sessions").deleteMany({ userId: user._id });
  await RateLimit.deleteMany({ key: new RegExp(`^login:${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:`) });
  await signIn("credentials", { email, password, redirectTo: localePath(l, "/dashboard") });
  return { ok: true };
}
