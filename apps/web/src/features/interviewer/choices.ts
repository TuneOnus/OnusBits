import { read, write } from "@/shared/storage";
import type { Coach } from "@/shared/types";

export type Choices = { coach: Coach; sound: boolean; company: string };
export const firstChoices: Choices = { coach: "en", sound: true, company: "" };
export const getChoices = () => read<Choices>("choices", firstChoices);
const CHANGED = "choices-changed";
export function saveChoices(c: Choices) {
  write("choices", c);
  dispatchEvent(new CustomEvent(CHANGED, { detail: c })); // with the choices, for a browser that saves nothing
}
/** Runs when a choice changes anywhere on the page. Returns how to stop. */
export function onChoices(run: (c: Choices) => void) {
  const tell = (e: Event) => run((e as CustomEvent<Choices>).detail);
  addEventListener(CHANGED, tell);
  return () => removeEventListener(CHANGED, tell);
}
