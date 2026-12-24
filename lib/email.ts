import { smtpSend } from "./smtp";

/**
 * Transactional email: sign-up and reset codes, payment notices, expiry notices.
 * Two ways to send (the first one configured wins):
 *   1. Resend's HTTP API:  RESEND_API_KEY  (+ EMAIL_FROM on a domain verified in Resend)
 *   2. Any SMTP host, e.g. Gmail with an app password (no domain needed):
 *        SMTP_HOST=smtp.gmail.com  SMTP_PORT=587  SMTP_USER=you@gmail.com  SMTP_PASS=<app password>
 *        EMAIL_FROM="Saappuwa <you@gmail.com>"      (SMTP_SECURE=true for port 465)
 * With neither, development prints the email to the server console (and the code is also kept in
 * the database, see lib/otp.ts); production logs an error and sends nothing.
 */

export type EmailProvider = "resend" | "smtp" | "none";
export const emailProvider = (): EmailProvider => (process.env.RESEND_API_KEY ? "resend" : process.env.SMTP_HOST ? "smtp" : "none");
export const emailConfigured = () => emailProvider() !== "none";

export type EmailMessage = { to: string; subject: string; html: string; text: string };

export async function sendEmail(msg: EmailMessage): Promise<boolean> {
  const provider = emailProvider();

  if (provider === "smtp") {
    const secure = process.env.SMTP_SECURE === "true";
    const user = process.env.SMTP_USER;
    try {
      await smtpSend(
        { host: process.env.SMTP_HOST!, port: Number(process.env.SMTP_PORT) || (secure ? 465 : 587), secure, user: user || undefined, pass: process.env.SMTP_PASS },
        { ...msg, from: process.env.EMAIL_FROM || (user ? `Saappuwa <${user}>` : "Saappuwa <no-reply@saappuwa.com>") },
      );
      return true;
    } catch (e) {
      console.error("[email:smtp]", e instanceof Error ? e.message : e); // never log the password
      return false;
    }
  }

  if (provider === "none") {
    if (process.env.NODE_ENV === "production") {
      console.error("[email] no email provider is set (RESEND_API_KEY or SMTP_HOST): email NOT sent to", msg.to);
      return false;
    }
    console.log(`[email:dev] to=${msg.to} subject="${msg.subject}"\n${msg.text}`);
    return true;
  }

  const base = (process.env.EMAIL_API_BASE || "https://api.resend.com").replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/emails`, {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || "Saappuwa <no-reply@saappuwa.com>", to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[email]", res.status, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (e) {
    console.error("[email]", e);
    return false;
  }
}
