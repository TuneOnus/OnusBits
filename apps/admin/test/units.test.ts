import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { readTarget } from "@/config/target";
import { readLimit } from "@/features/ai-limits/service";
import { byPath } from "@/shared/problems";
import { checkList, parseList, problemsIn, readable } from "@/features/questions/check";
import { codeChecks } from "@/features/questions/runCode";
import { blank } from "@/features/questions/Fields";
import { ADDABLE, KINDS, ordered } from "@/features/questions/kinds";
import type { Question } from "@/features/questions/types";

const files = (dir: string) => readdirSync(`src/${dir}`, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`);

test("features use each other only through index, and shared code uses no feature", () => {
  const wrong: string[] = [];
  for (const file of [...files("app"), ...files("features"), ...files("shared")])
    for (const [, path] of readFileSync(`src/${file}`, "utf8").matchAll(/from "([^"]+)"/g)) {
      const own = file.match(/^features\/[^/]+/)?.[0];
      if ((own && path.startsWith("../")) || /^@\/features\/[^/]+\//.test(path) || (file.startsWith("shared/") && path.includes("features/")) || (own && path.startsWith(`@/${own}`)))
        wrong.push(`${file}: ${path}`);
    }
  expect(wrong).toEqual([]);
});

test("only the exact servers, and no default: a missing, unknown or look-alike setting gives none", () => {
  const stageOrigin = "https://development-onusbits-admin.tuneonus.workers.dev";
  const good = readTarget("staging", stageOrigin);
  expect(readTarget("staging", stageOrigin, "development")).toEqual(good);
  for (const branch of ["main", "review", "staging", "admin-preview"])
    expect(readTarget("staging", stageOrigin, branch)).toBeNull();
  expect(readTarget("local", "http://localhost:3002", "development")).toBeNull();
  expect([good?.core, good?.api]).toEqual(["https://tuneonus-api-router-staging.tuneonus.workers.dev", "https://onusbits-api.onrender.com/onusbits/v1"]);
  expect(readTarget("local", "http://localhost:3002")?.api).toBe("http://localhost:5000/onusbits/v1");
  for (const [env, origin] of [
    [undefined, undefined], ["staging", undefined], ["staging", ""], ["", "http://localhost:3002"], ["production", "https://onusbits-admin.tuneonus.com"],
    ["staging", "https://onusbits-admin.tuneonus.com"], ["staging", "https://onusbits-admin-staging.tuneonus.workers.dev"], ["staging", "https://x.tuneonus.workers.dev"],
    ["staging", `${stageOrigin}/`], ["staging", `${stageOrigin}?x`], ["staging", "http://localhost:3002"], ["staging", "https://x.tuneonus.workers.dev/"],
    ["staging", "https://x.tuneonus.workers.dev.evil.example"], ["staging", "https://eviltuneonus.workers.dev"], ["staging", "http://x.tuneonus.workers.dev"],
    ["local", "https://x.tuneonus.workers.dev"], ["local", "http://localhost.evil.example:3002"], ["constructor", "http://localhost:3002"],
  ]) expect(readTarget(env, origin), `${env} ${origin}`).toBeNull();
});

test("an empty new question has every field its kind needs, and only words are missing", () => {
  for (const kind of ADDABLE) {
    const problems = problemsIn(kind, KINDS[kind].start!());
    expect(problems.length, kind).toBeGreaterThan(3);
    expect(problems.filter((p) => /expected (?!string to have|array to have)|Unrecognized/i.test(p) && !/>=1 characters/.test(p)), kind).toEqual([]);
  }
  expect(Object.keys(KINDS).sort()).toEqual(readdirSync("../../services/api/seed").filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", "")).sort());
});

test("starter questions pass the check, and reading order loses nothing", () => {
  for (const kind of Object.keys(KINDS))
    for (const q of JSON.parse(readFileSync(`../../services/api/seed/${kind}.json`, "utf8")) as Question[]) {
      expect(problemsIn(kind, q)).toEqual([]);
      expect(ordered(q)).toEqual(q);
    }
});

test("a new item copies the fields of the last one without its words", () => {
  expect(blank({ args: [[1], 2], expected: [3], hidden: true }, "tests")).toEqual({ args: [null, null], expected: null });
  expect(blank({ lines: [5, 7], severity: "must", say: "x", ta: "y" })).toEqual({ lines: [5, 7], severity: "must", say: "", ta: "" });
  expect(blank({ say: "x", why: "y", link: [["web", "cdn"], ["api"]] })).toEqual({ say: "", why: "", link: [["web"], ["api"]] });
});

test("problems are named as the form names them", () => {
  expect(byPath(["tests.0.args: Say: this", "plain"])).toEqual({ "tests.0.args": ["Say: this"], question: ["plain"] });
  expect(readable("tests.0.args: Say: this")).toBe("Tests › 1 › Argument values: Say: this");
  expect(checkList("resume", [{ id: "mine" }, { id: "mine" }], new Set(["mine"])).map((f) => [f.index, f.problems.filter((p) => p.startsWith("id:")).length])).toEqual([[0, 1], [1, 2]]);
  for (const bad of ["", "{", "[]", "3", "null", '["a"]', "[[]]", JSON.stringify(Array(201).fill({}))]) expect("error" in parseList(bad), bad).toBe(true);
});

test("a limit is empty or a whole number from 0 to a million", () => {
  expect(["", " ", "0", " 20 ", "1000000"].map(readLimit)).toEqual([null, null, 0, 20, 1_000_000]);
  for (const bad of ["-1", "1.5", "1e3", "1000001", "x", "٣"]) expect(readLimit(bad), bad).toBeUndefined();
});

test("every kind that says it holds code has code to run, and the others have none", () => {
  for (const [kind, { code }] of Object.entries(KINDS)) {
    const [q] = JSON.parse(readFileSync(`../../services/api/seed/${kind}.json`, "utf8")) as Question[];
    expect(codeChecks(kind, q).length > 0, kind).toBe(Boolean(code));
  }
});
