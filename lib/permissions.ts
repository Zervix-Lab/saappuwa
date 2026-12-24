import type { Role } from "./constants";

/** The signed-in user as seen by permission checks (built from the session). */
export type Actor = { id: string; role: Role; isSuperAdmin: boolean; verified?: boolean };

const isAdmin = (u: Actor | null | undefined): u is Actor => u?.role === "admin";
const isSuper = (u: Actor | null | undefined) => isAdmin(u) && u.isSuperAdmin === true;

/**
 * Single source of truth for who may do what. Check these in EVERY server
 * action / route handler (lib/auth-guards.ts), never only by hiding UI.
 *  - admin:                      review payments, suspend stalls, view everything
 *  - admin + isSuperAdmin:       + plans/prices, bank details, admins, hard delete
 */
export const can = {
  reviewPayment: (u: Actor | null | undefined) => isAdmin(u),
  suspendStall: (u: Actor | null | undefined) => isAdmin(u),
  viewAdmin: (u: Actor | null | undefined) => isAdmin(u),
  editPlans: (u: Actor | null | undefined) => isSuper(u),
  editBank: (u: Actor | null | undefined) => isSuper(u),
  manageAdmins: (u: Actor | null | undefined) => isSuper(u),
  hardDelete: (u: Actor | null | undefined) => isSuper(u),
} as const;

export type Permission = keyof typeof can;

/** Sellers may only touch their own resources (stall, items, payments). */
export const owns = (u: Actor | null | undefined, ownerId: unknown) =>
  !!u && ownerId != null && String(ownerId) === u.id;
