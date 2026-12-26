// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useVoice } from "@/features/voice";

afterEach(() => vi.unstubAllGlobals());

test("leaving the page closes the microphone, also in a browser that can't speak", () => {
  const mic = { start: vi.fn(), stop: vi.fn(), abort: vi.fn(), onend: null as null | (() => void) };
  vi.stubGlobal("SpeechRecognition", class { constructor() { return mic; } });
  expect(window.speechSynthesis).toBeUndefined();
  const { result, unmount } = renderHook(() => useVoice("en"));
  act(() => result.current.listen());
  expect(mic.start).toHaveBeenCalledTimes(1);
  unmount();
  expect(mic.abort).toHaveBeenCalled();
  mic.onend?.(); // the browser says that it stopped: it must not start again
  expect(mic.start).toHaveBeenCalledTimes(1);
});
