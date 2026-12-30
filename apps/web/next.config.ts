import path from "node:path";
import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// The support chat, when it is on, calls OnusSync from the browser.
const supportOrigin = process.env.NEXT_PUBLIC_ONUSSYNC_URL && process.env.NEXT_PUBLIC_ONUSSYNC_APP_ID ? ` ${new URL(process.env.NEXT_PUBLIC_ONUSSYNC_URL).origin}` : "";

const pageCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  // The lesson tutor calls Google straight from the browser, with the learner's own key.
  `connect-src 'self' https://generativelanguage.googleapis.com${supportOrigin}`,
  "font-src 'self' data:",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// People's code runs only inside these workers, in their own browser.
const workerCsp =
  "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'";

const config: NextConfig = {
  // Turbopack needs the API seed directory in development. Keep the production
  // tracing root at apps/web so OpenNext finds the standalone output.
  turbopack: dev ? { root: path.resolve(__dirname, "../..") } : {},
  // A course on a developer's machine must never ride along into a deploy.
  outputFileTracingExcludes: { "*": ["private/**"] },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/((?!runner/).*)",
        headers: [
          { key: "Content-Security-Policy", value: pageCsp },
          // Set by the preview build, so that search engines leave it out.
          ...(process.env.NOINDEX === "yes" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        ],
      },
      { source: "/runner/:path*", headers: [{ key: "Content-Security-Policy", value: workerCsp }] },
      {
        source: "/pyodide/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ];
  },
};

export default config;
