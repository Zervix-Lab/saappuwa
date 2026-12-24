/**
 * Send one test email with your current email settings.   npm run test:email -- you@example.com
 *
 * Use it right after you set RESEND_API_KEY or SMTP_* in .env.local, to see that sign-up codes will
 * really arrive. It prints which provider is used and whether the send worked (never the password).
 */
import { emailProvider, sendEmail } from "../lib/email";
import { renderBilingual } from "../lib/mail-templates";

async function main() {
  const to = (process.argv[2] ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    console.error("Usage: npm run test:email -- you@example.com");
    process.exitCode = 1;
    return;
  }
  const provider = emailProvider();
  console.log(`Provider: ${provider}${provider === "smtp" ? ` (${process.env.SMTP_HOST}:${process.env.SMTP_PORT || (process.env.SMTP_SECURE === "true" ? 465 : 587)}, user ${process.env.SMTP_USER || "-"})` : ""}`);
  if (provider === "none") console.log("No provider is set: the email will only be printed below (set RESEND_API_KEY, or SMTP_HOST + SMTP_USER + SMTP_PASS).");
  const mail = renderBilingual(
    "Saappuwa test email · සාප්පුව පරීක්ෂණ ඊමේල්",
    { paras: ["This is a test from Saappuwa. If you can read this, sign-up codes and payment notices will reach your sellers."] },
    { paras: ["මේක සාප්පුවේ පරීක්ෂණ ඊමේල් එකක්. ඔබට මේක කියවන්න පුළුවන් නම්, ලියාපදිංචි කේත සහ ගෙවීම් පණිවිඩ ඔබේ වෙළෙන්දන්ට ලැබෙනවා."] },
  );
  const ok = await sendEmail({ to, ...mail });
  if (provider === "none") {
    // Dev mode only prints the email: say so clearly instead of "Sent".
    console.log("✗ NOT sent: no email provider is configured. Add SMTP_* or RESEND_API_KEY to .env and run this again.");
    process.exitCode = 1;
    return;
  }
  console.log(ok ? `✓ Sent to ${to}. Check the inbox (and spam).` : "✗ Not sent. See the error above.");
  process.exitCode = ok ? 0 : 1;
}

main();
