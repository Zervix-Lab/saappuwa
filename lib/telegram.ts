import { connectDB } from "./db";
import { absoluteUrl } from "./site";
import { formatRs } from "./whatsapp";
import { Payment } from "@/models/Payment";
import { Plan } from "@/models/Plan";
import { Stall } from "@/models/Stall";
import { User } from "@/models/User";

/**
 * Admin alerts via a Telegram bot (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID).
 * Best effort: missing config, timeouts or Telegram errors never affect the
 * seller's request (callers run this with `after()`, once the response is sent).
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const telegramConfigured = () => !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

export async function sendTelegram(html: string): Promise<boolean> {
  if (!telegramConfigured()) return false;
  const base = (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: html, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("[telegram]", res.status, (await res.text()).slice(0, 200));
    return res.ok;
  } catch (e) {
    console.error("[telegram]", e);
    return false;
  }
}

/** "New payment" alert: seller, shop, amount, plan, reference, and a link to the admin page. */
export async function notifyPaymentSubmitted(paymentId: string): Promise<boolean> {
  if (!telegramConfigured()) return false;
  await connectDB();
  const p = await Payment.findById(paymentId).lean();
  if (!p) return false;
  const [stall, seller, plan, renewal] = await Promise.all([
    Stall.findById(p.stallId, { name: 1, slug: 1, status: 1 }).lean(),
    User.findById(p.userId, { name: 1, email: 1 }).lean(),
    Plan.findById(p.planId, { name: 1 }).lean(),
    Payment.exists({ stallId: p.stallId, status: "approved" }),
  ]);
  const lines = [
    `💰 <b>New payment${renewal ? " (renewal)" : ""}</b>`,
    `Shop: ${esc(stall?.name ?? "?")} · saappuwa.com/${esc(stall?.slug ?? "?")}`,
    `Seller: ${esc(seller?.name || "?")} (${esc(seller?.email ?? "?")})`,
    `Amount: <b>Rs. ${formatRs(p.amountLKR)}</b> · ${esc(plan?.name ?? "?")}`,
    p.method ? `Paid by: ${p.method === "bank_deposit" ? "bank deposit" : "online transfer"}` : "",
    p.reference ? `Ref: <code>${esc(p.reference)}</code>` : "Ref: (none)",
    `Review: ${absoluteUrl(`/admin/payments/${paymentId}`)}`,
  ];
  return sendTelegram(lines.filter(Boolean).join("\n"));
}
