import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@seed": fileURLToPath(new URL("../../services/api/seed", import.meta.url)),
      // The API's rules, read by two tests, use this app's zod: a build host installs only this folder's packages.
      zod: fileURLToPath(new URL("./node_modules/zod", import.meta.url)),
    },
  },
  oxc: { jsx: { runtime: "automatic" } },
  test: { testTimeout: 60_000 },
});
