import type { NextConfig } from "next";

/**
 * Security headers applied to every route.
 * A nonce-based CSP lands in Phase 2 alongside the first CMS-authored content,
 * because it requires the middleware to mint a nonce per request and the
 * Tiptap renderer to be the only HTML injection path. Until then, no
 * dangerouslySetInnerHTML exists in the codebase (asserted by review).
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The floating dev indicator ("Compiling…") is noise for a church app demo
  // and makes the app feel slower than it is. Production has none regardless.
  devIndicators: false,
  images: {
    // No remote hosts are allowed until real media exists (Phase 2/5).
    // Adding a host is a deliberate, reviewed change.
    remotePatterns: [],
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
