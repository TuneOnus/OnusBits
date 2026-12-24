import { read, write } from "@/shared/storage";
import type { CodeLang } from "./types";

export const getCodeLang = () => read<CodeLang>("code-language", "python");
export const saveCodeLang = (lang: CodeLang) => write("code-language", lang);
