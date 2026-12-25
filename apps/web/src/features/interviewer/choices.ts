import { read, write } from "@/shared/storage";
import type { Coach } from "@/shared/types";

export type Choices = { coach: Coach; sound: boolean; company: string };
export const firstChoices: Choices = { coach: "en", sound: true, company: "" };
export const getChoices = () => read<Choices>("choices", firstChoices);
export const saveChoices = (c: Choices) => write("choices", c);
