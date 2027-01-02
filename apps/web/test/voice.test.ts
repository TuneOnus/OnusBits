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

const mics = () => {
  const made: any[] = [];
  vi.stubGlobal("SpeechRecognition", class { start = vi.fn(); stop = vi.fn(); abort = vi.fn(); constructor() { made.push(this); } });
  return made;
};

test("a microphone that gives no words and no error is explained, until words arrive", () => {
  vi.useFakeTimers();
  const made = mics();
  const { result } = renderHook(() => useVoice("en"));
  act(() => result.current.listen());
  act(() => vi.advanceTimersByTime(8000));
  expect(result.current.micError).toContain("No words have come through");
  act(() => made[0].onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "a queue" } }] }));
  expect(result.current.micError).toBe("");
  expect(result.current.heard).toBe("a queue");
  vi.useRealTimers();
});

test("a stopped recognition doesn't start again beside the next one", () => {
  const made = mics();
  const { result } = renderHook(() => useVoice("en"));
  act(() => result.current.listen());
  act(() => result.current.stopListening());
  act(() => result.current.listen());
  act(() => made[0].onend()); // late news from the first one
  expect(made[0].start).toHaveBeenCalledTimes(1);
  expect(result.current.listening).toBe(true);
});
