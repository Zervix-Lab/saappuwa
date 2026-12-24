import { connectDB } from "./db";
import { formatDate } from "./dates";
import { sendEmail } from "./email";
import { renderBilingual } from "./mail-templates";
import { absoluteUrl, displayUrl } from "./site";
import { formatRs } from "./whatsapp";
import { Payment } from "@/models/Payment";
import { Plan } from "@/models/Plan";
import { Stall } from "@/models/Stall";
import { User } from "@/models/User";

/**
 * Emails to the SELLER about their payment: "we got your slip", "approved: you're live", "not approved: why".
 * Best effort and bilingual (English + Sinhala in one email). Callers run these with `after()`, so an email
 * problem can never slow down or fail the seller's or the admin's request.
 */

async function load(paymentId: string) {
  await connectDB();
  const p = await Payment.findById(paymentId).lean();
  if (!p) return null;
  const [stall, seller, plan] = await Promise.all([
    Stall.findById(p.stallId, { name: 1, slug: 1, status: 1, expiresAt: 1 }).lean(),
    User.findById(p.userId, { email: 1 }).lean(),
    Plan.findById(p.planId, { name: 1 }).lean(),
  ]);
  if (!stall || !seller?.email) return null;
  return { p, stall, to: seller.email, plan: plan?.name ?? "" };
}

/** Slip submitted: "we got it, live within 24 hours". */
export function renderReceivedEmail(i: { shop: string; plan: string; amountLKR: number }) {
  const amount = formatRs(i.amountLKR);
  return renderBilling("We received your payment slip · ඔබේ ස්ලිප් එක ලැබුණා", {
    en: {
      paras: [
        `Thanks! We received your slip for ${i.plan} (Rs. ${amount}) for "${i.shop}".`,
        "Our team checks it, and your shop goes live within 24 hours. We'll email you as soon as it's done. You can keep adding items while you wait.",
      ],
      cta: { label: "Open my dashboard", href: absoluteUrl("/dashboard") },
    },
    si: {
      paras: [
        `ස්තූතියි! "${i.shop}" සඳහා ${i.plan} (රු. ${amount}) ස්ලිප් එක ලැබුණා.`,
        "අපේ කණ්ඩායම පරීක්ෂා කරනවා, ඔබේ සාප්පුව පැය 24ක් ඇතුළත ලයිව් වෙනවා. ඒක ඉවර වුණාම ඊමේල් එකක් එවනවා. බලා ඉන්න අතරේ භාණ්ඩ එකතු කරන්න පුළුවන්.",
      ],
      cta: { label: "මගේ ඩෑෂ්බෝඩ් එක", href: absoluteUrl("/si/dashboard") },
    },
  });
}

/** Approved: "you're live until …". */
export function renderApprovedEmail(i: { shop: string; slug: string; expiresAt: Date | null }) {
  const link = displayUrl(`/${i.slug}`);
  const en = i.expiresAt ? formatDate(i.expiresAt, "en") : "";
  const si = i.expiresAt ? formatDate(i.expiresAt, "si") : "";
  return renderBilling("Your Saappuwa shop is live! · ඔබේ සාප්පුව ලයිව්!", {
    en: {
      paras: [`Good news: your payment was approved and "${i.shop}" is live${en ? ` until ${en}` : ""}.`, `Your link: ${link}. Share it on Facebook, Instagram and WhatsApp, and orders will come straight to your WhatsApp.`],
      cta: { label: "Open my shop", href: absoluteUrl(`/${i.slug}`) },
      note: en ? "We'll remind you a few days before the month ends." : undefined,
    },
    si: {
      paras: [`සුභ ආරංචියක්: ඔබේ ගෙවීම අනුමත වුණා, "${i.shop}" ${si ? `${si} දක්වා ` : ""}ලයිව්.`, `ඔබේ ලින්ක් එක: ${link}. Facebook, Instagram, WhatsApp වල බෙදාගන්න, ඇණවුම් කෙලින්ම ඔබේ WhatsApp එකට එනවා.`],
      cta: { label: "මගේ සාප්පුව බලන්න", href: absoluteUrl(`/si/${i.slug}`) },
      note: si ? "මාසය ඉවර වෙන්න දවස් කිහිපයකට කලින් මතක් කරනවා." : undefined,
    },
  });
}

/** Rejected: the reason, and where to try again. */
export function renderRejectedEmail(i: { shop: string; amountLKR: number; reason: string; goLive: boolean }) {
  const amount = formatRs(i.amountLKR);
  const path = i.goLive ? "/dashboard/go-live" : "/dashboard/billing";
  return renderBilling("Your payment wasn't approved · ගෙවීම අනුමත වුණේ නැහැ", {
    en: {
      paras: [`We couldn't approve your payment of Rs. ${amount} for "${i.shop}".`, `Reason: ${i.reason}`, "Please check the details and submit the payment again. Your account, items and settings are safe."],
      cta: { label: "Submit the payment again", href: absoluteUrl(path) },
    },
    si: {
      paras: [`"${i.shop}" සඳහා රු. ${amount} ගෙවීම අනුමත කරන්න බැරි වුණා.`, `හේතුව: ${i.reason}`, "කරුණාකර විස්තර පරීක්ෂා කරලා ගෙවීම නැවත ඉදිරිපත් කරන්න. ඔබේ ගිණුම, භාණ්ඩ, සැකසුම් ආරක්ෂිතයි."],
      cta: { label: "ගෙවීම නැවත ඉදිරිපත් කරන්න", href: absoluteUrl(`/si${path}`) },
    },
  });
}

type Both = { en: Parameters<typeof renderBilingual>[1]; si: Parameters<typeof renderBilingual>[2] };
const renderBilling = (subject: string, b: Both) => renderBilingual(subject, b.en, b.si);

export async function emailPaymentReceived(paymentId: string): Promise<boolean> {
  const d = await load(paymentId);
  return d ? sendEmail({ to: d.to, ...renderReceivedEmail({ shop: d.stall.name, plan: d.plan, amountLKR: d.p.amountLKR }) }) : false;
}

/** After an admin decision: approved or rejected, whichever the payment now is. */
export async function emailPaymentDecision(paymentId: string): Promise<boolean> {
  const d = await load(paymentId);
  if (!d) return false;
  if (d.p.status === "approved") return sendEmail({ to: d.to, ...renderApprovedEmail({ shop: d.stall.name, slug: d.stall.slug, expiresAt: d.stall.expiresAt ?? null }) });
  if (d.p.status === "rejected")
    return sendEmail({ to: d.to, ...renderRejectedEmail({ shop: d.stall.name, amountLKR: d.p.amountLKR, reason: d.p.rejectReason || "—", goLive: d.stall.status !== "active" }) });
  return false;
}
