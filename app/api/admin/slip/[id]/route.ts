import { NextResponse } from "next/server";
import { getActor } from "@/lib/auth-guards";
import { assetFormat, cloudinaryConfigured, privateDownloadUrl } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { can } from "@/lib/permissions";
import { Payment } from "@/models/Payment";

/**
 * View a payment slip: admins only (404 for everyone else, like /admin).
 * Each request mints a fresh signed Cloudinary download URL that expires in
 * 5 minutes and redirects to it, so no long-lived slip link ever exists in
 * HTML, logs or browser history.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/slip/[id]">) {
  const actor = await getActor();
  if (!actor?.verified || !can.reviewPayment(actor)) return new NextResponse("Not found", { status: 404 });
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{24}$/.test(id)) return new NextResponse("Not found", { status: 404 });
  if (!cloudinaryConfigured()) return new NextResponse("Cloudinary is not configured", { status: 503 });

  await connectDB();
  const pay = await Payment.findById(id, { slipPublicId: 1 }).lean();
  if (!pay?.slipPublicId) return new NextResponse("Not found", { status: 404 });
  const format = await assetFormat(pay.slipPublicId, "authenticated");
  if (!format) return new NextResponse("Couldn't load the slip from Cloudinary", { status: 502 });

  return NextResponse.redirect(privateDownloadUrl(pay.slipPublicId, format, 300), {
    status: 302,
    headers: { "cache-control": "private, no-store", "referrer-policy": "no-referrer" },
  });
}
