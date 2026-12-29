import { geminiModel } from "./models";

// Which AI answers. Change it in the environment, not here.
const provider = process.env.AI_PROVIDER === "claude" ? "claude" : "gemini";

export const ai = {
  provider,
  model:
    provider === "claude"
      ? process.env.ANTHROPIC_MODEL || "claude-opus-5-6"
      : process.env.GEMINI_MODEL || geminiModel,
  key: () => (provider === "claude" ? process.env.ANTHROPIC_API_KEY : process.env.GEMINI_API_KEY) ?? "",
  // On Google's free tier, what is sent may be used to improve Google's products and read by reviewers.
  freeTier: provider === "gemini" && process.env.GEMINI_PAID !== "yes",
  // Google's free tier is reported to stop at 500 a day for the default model.
  // 0 turns the AI off, so an empty setting is not the same as 0.
  callsPerDay: /^\d+$/.test(process.env.AI_CALLS_PER_DAY?.trim() ?? "") ? Number(process.env.AI_CALLS_PER_DAY) : (provider === "gemini" ? 450 : 300),
  callsPerPersonPer10Min: 60,
};
