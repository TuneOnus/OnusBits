// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Waking } from "@/app/Waking";

afterEach(() => { cleanup(); vi.unstubAllEnvs(); });

test.each([
  ["https://onusbits-api.onrender.com/onusbits/v1", "https://onusbits-api.onrender.com/health"],
  ["https://api.tuneonus.com/onusbits/v1", undefined], // doesn't sleep
  ["https://onrender.com.example.com/onusbits/v1", undefined],
  ["", undefined],
])("with the API at '%s' the browser knocks at %s", (api, at) => {
  vi.stubEnv("API_URL", api);
  const { container } = render(<Waking what="exercises" />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe(at);
  expect(container.textContent).toContain("Loading exercises");
});
