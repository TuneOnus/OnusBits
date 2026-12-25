import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@seed": fileURLToPath(new URL("../../services/api/seed", import.meta.url)),
    },
  },
  oxc: { jsx: { runtime: "automatic" } },
  test: { testTimeout: 60_000 },
});
