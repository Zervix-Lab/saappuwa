import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy. Scripts only from this site (inline is still allowed:
 * the LOW-preset boot script, JSON-LD and Next's inline runtime would otherwise
 * need per-request nonces, which would make every page dynamic and uncacheable).
 * What it does block: scripts/styles/frames/plugins from any other origin, this
 * site being framed (clickjacking), <base> hijacking, and forms posting anywhere
 * but here (+ Google sign-in, which redirects from a form post).
 */
/** Cloudinary API origin: payment slips are shown via signed download URLs on it. */
const cloudinaryApi = (() => {
  try { return new URL(process.env.CLOUDINARY_API_BASE || "https://api.cloudinary.com").origin; } catch { return "https://api.cloudinary.com"; }
})();

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://res.cloudinary.com ${cloudinaryApi}`,
  "font-src 'self' data:",
  // the dashboard uploads straight to Cloudinary (signed); dev needs the HMR socket
  `connect-src 'self' https://api.cloudinary.com${dev ? " ws: wss:" : ""}`,
  "media-src 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "manifest-src 'self'",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          // a page opened from another site can't reach back into ours through window.opener
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
