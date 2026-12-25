import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import cache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Pages made at build time are served from the Worker's own files: no KV, R2 or other storage to create.
export default defineCloudflareConfig({ incrementalCache: cache });
