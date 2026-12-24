"use server";

import { createHash } from "node:crypto";
import { AuthError, CredentialsSignin } from "next-auth";
import { cookies, headers } from "next/headers";
import { signIn } from "@/auth";
import { safeCallback } from "@/lib/auth-guards";
import { GOOGLE_AUTH, PLAN_COOKIE } from "@/lib/constants";
import { isLocale, localePath } from "@/lib/i18n/config";
import { sendOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { registerAccount } from "@/lib/services/account";
import { SLUG_RE } from "@/lib/slug-core";
import { registerSchema } from "@/lib/validation";

/**
 * Email/password auth. Successful calls end in a redirect (thrown by signIn),
 * failures return an error code for the form to show. Google sign-up keeps
 * the chosen package in a short-lived cookie across the Google round trip.
 */

const lang = (l: unknown) => (typeof l === "string" && isLocale(l) ? l : "en");
const onboarding = (l: string, slug?: string) =>
  localePath(lang(l), "/dashboard/onboarding") + (slug && SLUG_RE.test(slug) ? `?slug=${slug}` : "");

async function visitor() {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim();
  return createHash("sha256").update(`${ip}|${process.env.AUTH_SECRET ?? ""}`).digest("base64url").slice(0, 16);
}

export type RegisterResult = { ok: false; error: string; field?: string };

export async function registerAction(l: string, input: unknown, slug?: string): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message ?? "generic", field: issue?.path[0] !== undefined ? String(issue.path[0]) : undefined };
  }
  // per network AND per email (so nobody can use sign-up to flood one person's inbox with codes)
  if (!(await rateLimit(`register:${await visitor()}`, 5, 3600)) || !(await rateLimit(`register-email:${parsed.data.email}`, 4, 3600))) return { ok: false, error: "rate_limited" };
  const r = await registerAccount(parsed.data);
  if (!r.ok) return { ok: false, error: r.error, field: r.error === "plan_invalid" ? "planId" : "email" };
  // Email the confirmation code, sign in, then the code page (→ shop setup). signIn throws the redirect.
  const sent = await sendOtp(parsed.data.email, "verify", lang(l));
  // If the email didn't go out the code page says so (and "send a new code" works at once) instead of leaving them waiting.
  const verify = `${localePath(lang(l), "/verify")}?next=${encodeURIComponent(onboarding(l, slug))}${sent.ok ? "" : "&mail=failed"}`;
  await signIn("credentials", { email: parsed.data.email, password: parsed.data.password, redirectTo: verify });
  return { ok: false, error: "generic" };
}

export async function loginAction(l: string, input: unknown, callbackUrl?: string): Promise<{ ok: false; error: "invalid_credentials" | "rate_limited" }> {
  const { email, password } = (input ?? {}) as { email?: unknown; password?: unknown };
  try {
    await signIn("credentials", {
      email: typeof email === "string" ? email : "",
      password: typeof password === "string" ? password : "",
      redirectTo: safeCallback(callbackUrl, localePath(lang(l), "/dashboard")),
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return { ok: false, error: e instanceof CredentialsSignin && e.code === "rate_limited" ? "rate_limited" : "invalid_credentials" };
    }
    throw e; // the success redirect
  }
  return { ok: false, error: "invalid_credentials" };
}

/** "Sign up with Google" on the register page: remember the package, then go to Google. */
export async function googleRegisterAction(l: string, planId: string, slug?: string): Promise<void> {
  if (!GOOGLE_AUTH) return; // on hold
  if (/^[a-f0-9]{24}$/.test(planId))
    (await cookies()).set(PLAN_COOKIE, planId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 3600, path: "/" });
  await signIn("google", { redirectTo: onboarding(l, slug) });
}
