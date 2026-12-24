import { z } from "zod";
import { RESERVED_SLUGS, SLUG_RE } from "./slug-core";

export { RESERVED_SLUGS, SLUG_RE, slugify } from "./slug-core";

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SLUG_RE, "Use 3–30 letters, numbers or hyphens (not at the start or end).")
  .refine((s) => !s.includes("--"), "Avoid double hyphens.")
  .refine((s) => !RESERVED_SLUGS.has(s), "That name is reserved. Try another.");
