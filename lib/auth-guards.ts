import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { can, type Actor, type Permission } from "./permissions";

/** Current signed-in user as an Actor, or null. Cached per request (one session lookup). */
export const getActor = cache(async (): Promise<Actor | null> => {
  const session = await auth();
  const u = session?.user;
  if (!u?.id) return null;
  return { id: u.id, role: u.role, isSuperAdmin: u.isSuperAdmin, verified: u.verified === true };
});

const siPrefix = (cb: string) => cb === "/si" || cb.startsWith("/si/");

/** Only allow same-site relative paths as post-login destinations. */
export function safeCallback(path: string | undefined | null, fallback = "/dashboard") {
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : fallback;
}

/** Signed in (verified or not): only for the email-code page itself. */
export async function requireSession(callbackPath: string): Promise<Actor> {
  const actor = await getActor();
  if (!actor) {
    const cb = safeCallback(callbackPath);
    redirect(`${siPrefix(cb) ? "/si/login" : "/login"}?callbackUrl=${encodeURIComponent(cb)}`);
  }
  return actor;
}

/**
 * Pages: signed-in AND verified users (otherwise → /login, or → /verify for
 * email/password accounts that haven't confirmed their email code yet).
 */
export async function requireUser(callbackPath = "/dashboard"): Promise<Actor> {
  const actor = await requireSession(callbackPath);
  if (!actor.verified) {
    const cb = safeCallback(callbackPath);
    redirect(`${siPrefix(cb) ? "/si/verify" : "/verify"}?next=${encodeURIComponent(cb)}`);
  }
  return actor;
}

/** Pages: admins only. Everyone else gets a 404 (admin area is invisible). */
export async function requireAdmin(): Promise<Actor> {
  const actor = await getActor();
  if (!actor || !actor.verified || !can.viewAdmin(actor)) notFound();
  return actor;
}

/** Pages: super admins only (404 for everyone else, including normal admins). */
export async function requireSuperAdmin(): Promise<Actor> {
  const actor = await getActor();
  if (!actor || !actor.verified || !can.manageAdmins(actor)) notFound();
  return actor;
}

/** Thrown by `authorize` when a mutation is not allowed. */
export class AuthzError extends Error {
  constructor(message = "Not allowed") {
    super(message);
    this.name = "AuthzError";
  }
}

/**
 * Server actions / route handlers: require a permission and return the actor.
 * Use at the TOP of every mutation, e.g. `const actor = await authorize("reviewPayment")`.
 */
export async function authorize(permission: Permission): Promise<Actor> {
  const actor = await getActor();
  if (!actor || !actor.verified || !can[permission](actor)) throw new AuthzError();
  return actor;
}

/** Server actions / route handlers: any signed-in user (sellers acting on their own data). */
export async function authorizeUser(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) throw new AuthzError("Please sign in");
  if (!actor.verified) throw new AuthzError("Please confirm your email first");
  return actor;
}
