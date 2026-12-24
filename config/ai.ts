export const ai = {
  model: process.env.ANTHROPIC_MODEL || "claude-opus-5-6",
  callsPerDay: Number(process.env.AI_CALLS_PER_DAY) || 300,
  callsPerPersonPer10Min: 60,
};
