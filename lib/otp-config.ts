/** Email-code limits. Plain constants, safe to import from client components (lib/otp.ts is server-only). */
export const OTP_TTL_MIN = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_SEC = 60;
