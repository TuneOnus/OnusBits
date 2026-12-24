import { read, write } from "@/shared/storage";
import type { Coach } from "@/shared/types";
import type { CodeLang } from "./types";

export type Choices = { coach: Coach; codeLang: CodeLang; sound: boolean };
export const getChoices = () => read<Choices>("choices", { coach: "en", codeLang: "python", sound: true });
export const saveChoices = (c: Choices) => write("choices", c);
