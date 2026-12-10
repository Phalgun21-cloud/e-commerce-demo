import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Ship the demo database snapshot with every serverless function (copied to /tmp at runtime).
  outputFileTracingIncludes: { "/**": ["./data/seed.db"] },
  images: {
    formats: ["image/webp"], // sources are already WebP; on-demand AVIF encoding was slow on first request
    qualities: [60, 75],
    localPatterns: [{ pathname: "/images/**" }, { pathname: "/uploads/**" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
