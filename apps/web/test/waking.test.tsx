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
  expect(container.querySelector("[data-knock]")?.textContent.match(/\("(.*)"\)$/)?.[1]).toBe(at);
  expect(container.textContent).toContain("Loading exercises");
});

test("it knocks again while the page waits, and stops when the page is there", () => {
  vi.useFakeTimers();
  const asked: string[] = [];
  vi.stubGlobal("Image", class { set src(at: string) { asked.push(at.split("?")[1]); } });
  vi.stubEnv("API_URL", "https://onusbits-api.onrender.com/onusbits/v1");
  const { container, unmount } = render(<><Waking what="course" /><Waking what="exercises" /></>);
  for (const script of container.querySelectorAll("[data-knock]")) new Function(script.textContent)(); // the test page runs no scripts
  vi.advanceTimersByTime(6_000);
  expect(asked).toEqual(["0", "1"]); // once each, for two waiting parts
  unmount();
  vi.advanceTimersByTime(60_000);
  expect(asked).toHaveLength(2);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
