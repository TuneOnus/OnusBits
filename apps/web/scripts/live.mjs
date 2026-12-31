// The public site, free version: node scripts/live.mjs build | deploy. "deploy" always builds first, so a preview
// build, which search engines are told to leave out, never goes live.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const what = process.argv[2];
if (!["build", "deploy"].includes(what)) throw new Error("Say build or deploy.");

// Any of these would end up in the Worker, and turn on accounts, AI, payments or the support chat without a decision.
const set = ["API_URL", "API_SECRET", "AI_PROVIDER", "GEMINI_API_KEY", "ANTHROPIC_API_KEY", "APP_ACCESS_CODE", "NOINDEX",
  "PREVIEW_ONUSSYNC_URL", "PREVIEW_ONUSSYNC_APP_ID", "PREVIEW_CHAT_USER"].filter((name) => process.env[name]);
const files = readdirSync(".").filter((f) => (f.startsWith(".env") && f !== ".env.example") || f.startsWith(".dev.vars"));
if (set.length || files.length) {
  console.error(`Not built. The free version has no settings. Remove: ${[...set, ...files].join(", ")}`);
  process.exit(1);
}
for (const step of what === "deploy" ? ["build", "deploy"] : ["build"]) {
  const { status } = spawnSync("node_modules/.bin/opennextjs-cloudflare", [step, "-c", "wrangler.live.jsonc"], { stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}
