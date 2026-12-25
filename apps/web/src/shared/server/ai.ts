import { ai } from "@/config/ai";
import { claude } from "./claude";
import { gemini } from "./gemini";

// Features ask the AI only through these two. Which company answers is a setting.
export const { say, judge } = ai.provider === "claude" ? claude : gemini;
