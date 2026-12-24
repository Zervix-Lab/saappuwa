import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthzError, authorizeUser } from "@/lib/auth-guards";
import { cloudinaryConfigured, uploadSignature } from "@/lib/cloudinary";
import { rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({ kind: z.enum(["logo", "cover", "item", "slip"]) });

/**
 * Signed direct upload: the browser uploads straight to Cloudinary with these
 * params, so files never pass through our server (Vercel body limit).
 * The signature pins the folder to the caller's own user folder.
 */
export async function POST(req: Request) {
  try {
    const actor = await authorizeUser();
    if (!cloudinaryConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
    // Slips get their own, tighter limit (spec: rate-limit slip uploads).
    const ok =
      parsed.data.kind === "slip" ? await rateLimit(`sign-slip:${actor.id}`, 10, 3600) : await rateLimit(`sign:${actor.id}`, 60, 600);
    if (!ok) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    return NextResponse.json(uploadSignature(actor.id, parsed.data.kind), { headers: { "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof AuthzError) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    throw e;
  }
}
