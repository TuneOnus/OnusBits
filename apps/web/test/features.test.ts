import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

const files = (dir: string) => readdirSync(`src/${dir}`, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`);

test("features use each other only through index or server, and shared code uses no feature", () => {
  const wrong: string[] = [];
  for (const file of [...files("app"), ...files("features"), ...files("shared")])
    for (const [, path] of readFileSync(`src/${file}`, "utf8").matchAll(/from "([^"]+)"/g)) {
      const own = file.match(/^features\/[^/]+/)?.[0];
      const climbsOut = path.startsWith("../") && own && file.split("/").length === 3;
      const inside = path.match(/^@\/features\/[^/]+\/(?!server$)/);
      const sharedUsesFeature = file.startsWith("shared/") && path.includes("features/");
      if (climbsOut || inside || sharedUsesFeature || (own && path.startsWith(`@/${own}`))) wrong.push(`${file}: ${path}`);
    }
  expect(wrong).toEqual([]);
});
