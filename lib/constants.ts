export const ROLES = ["seller", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const STALL_STATUSES = ["draft", "pending_payment", "payment_submitted", "active", "expired", "suspended"] as const;
export type StallStatus = (typeof STALL_STATUSES)[number];

export const PAYMENT_STATUSES = ["pending", "approved", "rejected"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** How the seller paid: internet/mobile-banking transfer, or a deposit at a bank. Both are checked from the slip. */
export const PAYMENT_METHODS = ["online_transfer", "bank_deposit"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** We tell sellers their shop goes live within this many hours of submitting a payment; the admin queue flags older ones. */
export const GO_LIVE_HOURS = 24;

export const CATEGORIES = ["home-bakers", "handmade", "thrift", "plants", "snacks", "crafts", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const MAX_ITEM_IMAGES = 5;
export const CLICK_TTL_DAYS = 90;

/** Sri Lankan WhatsApp numbers in E.164: +94 followed by 9 digits. */
export const WHATSAPP_E164 = /^\+94\d{9}$/;

/** Google sign-in is ON HOLD. Set NEXT_PUBLIC_GOOGLE_AUTH=true (+ AUTH_GOOGLE_ID/SECRET) and rebuild to bring it back. */
export const GOOGLE_AUTH = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";

/** Cookie carrying the package picked on the register page across a Google sign-up (1 hour). */
export const PLAN_COOKIE = "saappuwa-plan";

/**
 * The three monthly packages. Single source for `npm run seed:plans` AND the
 * landing page's pricing section (a static page can't wait on the database).
 * Live prices are whatever the super admin sets in /admin/plans: if you change
 * a price there, change it here too (and run `seed:plans -- --update-prices`).
 */
export const DEFAULT_PLANS = [
  { name: "Starter", priceLKR: 2000, durationDays: 30, maxItems: 25, features: ["Your own saappuwa.com link", "Orders on WhatsApp", "Click stats"], sort: 1 },
  { name: "Standard", priceLKR: 3000, durationDays: 30, maxItems: 60, features: ["Everything in Starter", "Up to 60 items"], sort: 2 },
  { name: "Pro", priceLKR: 5000, durationDays: 30, maxItems: 150, features: ["Everything in Standard", "Up to 150 items", "Priority support"], sort: 3 },
] as const;
