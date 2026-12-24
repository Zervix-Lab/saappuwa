import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { connectDB } from "./db";
import { OTP_MAX_ATTEMPTS, OTP_RESEND_SEC, OTP_TTL_MIN } from "./otp-config";
import { emailConfigured, sendEmail } from "./email";
import type { Locale } from "./i18n/config";
import { EmailOtp } from "@/models/EmailOtp";

/**
 * Email one-time codes. 6 digits, valid 10 minutes, at most 5 wrong tries,
 * one live code per email + purpose (a new send replaces the old code), and
 * at least 60 s between sends. Only a keyed hash of the code is stored (plus the
 * plain code in local dev when no email provider is set, see `keepPlain`).
 */

export type OtpPurpose = "verify" | "reset";
export { OTP_TTL_MIN, OTP_MAX_ATTEMPTS, OTP_RESEND_SEC };

const hash = (purpose: OtpPurpose, email: string, code: string) =>
  createHash("sha256").update(`${purpose}:${email}:${code}:${process.env.AUTH_SECRET ?? ""}`).digest("hex");

const COPY = {
  en: {
    verify: { subject: "Your Saappuwa code: {code}", lead: "Use this code to confirm your email address:" },
    reset: { subject: "Reset your Saappuwa password: {code}", lead: "Use this code to set a new password:" },
    expires: `The code expires in ${OTP_TTL_MIN} minutes. If you didn't ask for it, you can ignore this email.`,
  },
  si: {
    verify: { subject: "ඔබේ Saappuwa කේතය: {code}", lead: "ඔබේ ඊමේල් ලිපිනය තහවුරු කරන්න මේ කේතය පාවිච්චි කරන්න:" },
    reset: { subject: "Saappuwa මුරපදය අලුත් කරන්න: {code}", lead: "අලුත් මුරපදයක් දාන්න මේ කේතය පාවිච්චි කරන්න:" },
    expires: `කේතය විනාඩි ${OTP_TTL_MIN} කින් කල් ඉකුත් වෙනවා. ඔබ මෙය ඉල්ලුවේ නැත්නම්, මේ ඊමේල් එක නොසලකා හරින්න.`,
  },
} as const;

function render(lang: Locale, purpose: OtpPurpose, code: string) {
  const c = COPY[lang] ?? COPY.en;
  const subject = c[purpose].subject.replace("{code}", code);
  const text = `${c[purpose].lead}\n\n${code}\n\n${c.expires}\n\nSaappuwa · saappuwa.com`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0B0D12">
<p style="font-size:22px;font-weight:800;margin:0 0 16px">Saappuwa<span style="color:#F5B700">.</span></p>
<p style="font-size:15px;line-height:1.5">${c[purpose].lead}</p>
<p style="font-size:34px;font-weight:800;letter-spacing:8px;margin:20px 0;padding:14px 18px;background:#EEF1F6;border-radius:14px;text-align:center">${code}</p>
<p style="font-size:13px;color:#5B6270;line-height:1.5">${c.expires}</p></div>`;
  return { subject, text, html };
}

export type SendResult = { ok: true } | { ok: false; error: "cooldown" | "send_failed"; retryIn?: number };

/** Create (or replace) the code and email it. */
export async function sendOtp(email: string, purpose: OtpPurpose, lang: Locale, now = Date.now()): Promise<SendResult> {
  await connectDB();
  const existing = await EmailOtp.findOne({ email, purpose }).lean();
  if (existing) {
    const wait = Math.ceil((existing.lastSentAt.getTime() + OTP_RESEND_SEC * 1000 - now) / 1000);
    if (wait > 0) return { ok: false, error: "cooldown", retryIn: wait };
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // Local development without an email provider: also keep the plain code in the DB
  // (field `devCode`) so it can be read there. NEVER in production or when email is configured.
  const keepPlain = process.env.NODE_ENV !== "production" && !emailConfigured();
  await EmailOtp.updateOne(
    { email, purpose },
    {
      $set: { codeHash: hash(purpose, email, code), attempts: 0, expiresAt: new Date(now + OTP_TTL_MIN * 60e3), lastSentAt: new Date(now), ...(keepPlain ? { devCode: code } : {}) },
      ...(keepPlain ? {} : { $unset: { devCode: "" } }),
    },
    { upsert: true },
  );
  if (await sendEmail({ to: email, ...render(lang, purpose, code) })) return { ok: true };
  // The email didn't go out: forget this code, so "send a new code" works right away instead of after the 60 s cooldown.
  await EmailOtp.deleteOne({ email, purpose });
  return { ok: false, error: "send_failed" };
}

export type CheckResult = { ok: true } | { ok: false; error: "invalid" | "expired" | "too_many" };

/** Check a code. Success consumes it; 5 wrong tries burn it. */
export async function checkOtp(email: string, purpose: OtpPurpose, code: string, now = Date.now()): Promise<CheckResult> {
  await connectDB();
  const clean = code.replace(/\D/g, "");
  const otp = await EmailOtp.findOne({ email, purpose }).lean();
  if (!otp || otp.expiresAt.getTime() < now) return { ok: false, error: "expired" };
  if (otp.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, error: "too_many" };
  const want = Buffer.from(otp.codeHash, "hex");
  const got = Buffer.from(hash(purpose, email, clean), "hex");
  if (clean.length === 6 && got.length === want.length && timingSafeEqual(got, want)) {
    // Consume atomically: a code works once, even if submitted twice at the same time.
    const del = await EmailOtp.deleteOne({ _id: otp._id, codeHash: otp.codeHash });
    return del.deletedCount ? { ok: true } : { ok: false, error: "expired" };
  }
  const after = await EmailOtp.findOneAndUpdate({ _id: otp._id }, { $inc: { attempts: 1 } }, { new: true }).lean();
  return { ok: false, error: (after?.attempts ?? OTP_MAX_ATTEMPTS) >= OTP_MAX_ATTEMPTS ? "too_many" : "invalid" };
}
