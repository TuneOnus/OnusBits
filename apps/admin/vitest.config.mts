import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: { alias: { "@api": at("../../services/api/src"), "@": at("./src"), zod: at("./node_modules/zod") } },
  oxc: { jsx: { runtime: "automatic" } },
  test: { testTimeout: 30_000 },
});
