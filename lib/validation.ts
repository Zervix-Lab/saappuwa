import { z } from "zod";
import { findCityKey } from "./cities";
import { CATEGORIES, MAX_ITEM_IMAGES, PAYMENT_METHODS } from "./constants";
import { isWeakPassword } from "./password-policy";
import { normalizeLkMobile } from "./phone";
import { parseLkDate, todayLk } from "./dates";
import { slugSchema } from "./slug";

/** Server-side validation for every seller input (never trust the client). */

const publicId = z.string().trim().min(1).max(200).regex(/^[\w\-/]+$/);
const optionalPublicId = publicId.nullable().optional();

export const whatsappSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeLkMobile(v);
    if (!n) ctx.addIssue({ code: "custom", message: "whatsapp_invalid" });
    return n ?? "";
  });

export const stallCreateSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: slugSchema,
  whatsapp: whatsappSchema,
  category: z.enum(CATEGORIES),
  /** A town key from lib/cities.ts; old English names ("Kandy") are mapped so existing forms keep working. */
  city: z
    .string()
    .trim()
    .max(40)
    .transform((v, ctx) => {
      const key = findCityKey(v);
      if (!key) ctx.addIssue({ code: "custom", message: "city_invalid" });
      return key ?? "";
    }),
  logoPublicId: optionalPublicId,
  coverPublicId: optionalPublicId,
});
export type StallCreateInput = z.infer<typeof stallCreateSchema>;

export const stallUpdateSchema = stallCreateSchema.extend({
  bio: z.string().trim().max(300).default(""),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#F5B700"),
  coverPublicId: optionalPublicId,
});
export type StallUpdateInput = z.infer<typeof stallUpdateSchema>;

/** "3,500" / "3500" / 3500 → 3500 (whole rupees). */
const priceSchema = z
  .union([z.number(), z.string()])
  .transform((v) => (typeof v === "number" ? v : Number(String(v).replace(/[,\s]/g, ""))))
  .pipe(z.number().int().min(0).max(10_000_000));

export const itemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  price: priceSchema,
  description: z.string().trim().max(2000).default(""),
  images: z.array(publicId).max(MAX_ITEM_IMAGES).default([]),
  inStock: z.boolean().default(true),
  attrs: z
    .array(z.object({ k: z.string().trim().min(1).max(20), v: z.string().trim().min(1).max(60) }))
    .max(6)
    .default([]),
});
export type ItemInput = z.infer<typeof itemSchema>;

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/);

/** Bank reference numbers: case/space-insensitive ("ab 12-3" → "AB12-3"), empty = none. */
export const normalizeReference = (v: string) => v.toUpperCase().replace(/\s+/g, "");

export const PAYMENT_MAX_AGE_DAYS = 60;

export const paymentSchema = z.object({
  planId: objectIdSchema,
  slipPublicId: publicId,
  reference: z
    .string()
    .trim()
    .max(40)
    .transform(normalizeReference)
    .refine((v) => v === "" || /^[A-Z0-9\-/]{3,40}$/.test(v), "reference_invalid")
    .transform((v) => v || undefined),
  senderName: z.string().trim().min(2).max(80),
  method: z.enum(PAYMENT_METHODS).default("online_transfer"),
  /** Sri Lankan calendar day, not in the future, at most 60 days ago. */
  paidAt: z
    .string()
    .transform((v, ctx) => {
      const d = parseLkDate(v);
      const today = todayLk();
      const oldest = todayLk(new Date(Date.now() - PAYMENT_MAX_AGE_DAYS * 864e5));
      if (!d || v > today || v < oldest) {
        ctx.addIssue({ code: "custom", message: "date_invalid" });
        return z.NEVER;
      }
      return d;
    }),
});
export type PaymentInput = z.infer<typeof paymentSchema>;

/* ───────── Admin ───────── */

export const reasonSchema = z.string().trim().min(3).max(300);

const int = (min: number, max: number) =>
  z.union([z.number(), z.string()]).transform((v) => Number(String(v).replace(/[,\s]/g, ""))).pipe(z.number().int().min(min).max(max));

export const planSchema = z.object({
  name: z.string().trim().min(2).max(40),
  priceLKR: int(0, 1_000_000),
  durationDays: int(1, 3660),
  maxItems: int(1, 1000),
  /** One feature per line in the form. */
  features: z
    .union([z.array(z.string()), z.string()])
    .transform((v) => (Array.isArray(v) ? v : v.split(/\r?\n/)).map((f) => f.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(80)).max(8)),
  isActive: z.boolean(),
  sort: int(0, 1000),
});
export type PlanInput = z.infer<typeof planSchema>;

export const bankSchema = z.object({
  bankName: z.string().trim().min(2).max(60),
  branch: z.string().trim().max(60).default(""),
  accountName: z.string().trim().min(2).max(80),
  accountNumber: z.string().trim().regex(/^[0-9][0-9 \-]{3,28}[0-9]$/, "account_invalid"),
});
export type BankInput = z.infer<typeof bankSchema>;

/* ───────── Email/password sign-up ───────── */

export const registerSchema = z.object({
  name: z.string().trim().min(2, "name").max(60, "name"),
  email: z.string().trim().toLowerCase().max(254, "email").pipe(z.email("email")),
  mobile: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = normalizeLkMobile(v);
      if (!n) ctx.addIssue({ code: "custom", message: "mobile" });
      return n ?? "";
    }),
  password: z.string().min(8, "password").max(128, "password"),
  /** Optional: when no packages are set up yet, sellers choose one later in Billing. */
  planId: z.union([z.literal(""), z.string().regex(/^[a-f0-9]{24}$/, "plan")]).optional().transform((v) => v || undefined),
}).superRefine((v, ctx) => {
  if (isWeakPassword(v.password, v.email)) ctx.addIssue({ code: "custom", path: ["password"], message: "password_weak" });
});
export type RegisterInput = z.infer<typeof registerSchema>;
