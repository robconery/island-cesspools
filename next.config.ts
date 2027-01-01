import type { NextConfig } from "next";

/** Only this site's own files may load, and no other site may show it in a frame. */
const CONTENT = [
  "default-src 'self'",
  // The framework writes small scripts and styles into each page.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // The dev server needs a websocket and eval, so the strict rules start with a build.
        ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: CONTENT }] : []),
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // A plan's answers are in its address. Other sites only learn that someone came from here.
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
  redirects: async () => [
    { source: "/:path*", has: [{ type: "host", value: "www.islandcesspool.info" }], destination: "https://islandcesspool.info/:path*", permanent: true },
  ],
};

export default nextConfig;
