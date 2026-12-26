import path from "node:path";
import type { NextConfig } from "next";
import { readTarget } from "./src/config/target";

const dev = process.env.NODE_ENV !== "production";
const target = readTarget(process.env.NEXT_PUBLIC_ADMIN_ENV, process.env.NEXT_PUBLIC_ADMIN_ORIGIN, process.env.WORKERS_CI_BRANCH);
if (!target) throw new Error("Set the exact local or staging admin target. Cloudflare Builds may use only the development branch with the approved staging origin. See .env.example and src/config/target.ts.");

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  // The browser itself refuses to send a token anywhere else.
  `connect-src 'self' ${target.core} ${new URL(target.api).origin}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// Only the worker that runs a question's code may do so. It has no session, and can reach neither server.
const workerCsp = "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'";

const config: NextConfig = {
  // The question shapes are read from services/api. Production keeps its root here, so OpenNext finds the output.
  turbopack: dev ? { root: path.resolve(__dirname, "../..") } : {},
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/((?!runner/).*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "microphone=(), camera=(), geolocation=()" },
        ],
      },
      { source: "/runner/:path*", headers: [{ key: "Content-Security-Policy", value: workerCsp }, { key: "X-Content-Type-Options", value: "nosniff" }] },
    ];
  },
};

export default config;
