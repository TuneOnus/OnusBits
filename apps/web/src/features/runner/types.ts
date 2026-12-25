export type CodeLang = "python" | "javascript";
export type Test = { args: unknown[]; expected: unknown; hidden?: boolean };
export type TestResult = { ok: boolean; got: string | null; error: string; ms: number; log: string };
