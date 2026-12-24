import type { CodeLang } from "@/features/runner";
import { read, write } from "@/shared/storage";

export const getCodeLang = () => read<CodeLang>("code-language", "python");
export const saveCodeLang = (lang: CodeLang) => write("code-language", lang);
