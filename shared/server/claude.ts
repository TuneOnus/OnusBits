import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ai } from "@/config/ai";
import { badKey, busy, failed, noAnswer, type Provider, spoken, START, unreachable } from "./provider";

let client: Anthropic | undefined;
const api = () => (client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 })).beta.messages;

// If the safety check declines a request, the API retries it on another model.
const fallback = ai.model.includes("haiku")
  ? {}
  : { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const };

function explain(e: unknown): never {
  if (e instanceof Anthropic.AuthenticationError) throw badKey("ANTHROPIC_API_KEY");
  if (e instanceof Anthropic.RateLimitError) throw busy();
  if (e instanceof Anthropic.APIConnectionError) throw unreachable();
  if (e instanceof Anthropic.APIError) throw failed(e.status);
  throw e;
}

export const claude: Provider = {
  async say(system, turns, now) {
    const res = await api().create({
      ...fallback,
      model: ai.model,
      max_tokens: 4_000,
      output_config: { effort: "low" },
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [
        { role: "user", content: START },
        ...turns.map((t) => ({ role: t.who === "interviewer" ? ("assistant" as const) : ("user" as const), content: spoken(t) })),
        { role: "user", content: now },
      ],
    }).catch(explain);
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(" ").trim();
    if (res.stop_reason !== "end_turn" || !text) throw noAnswer(res.stop_reason);
    return text;
  },
  async judge(system, material, shape) {
    const res = await api().parse({
      ...fallback,
      model: ai.model,
      max_tokens: 12_000,
      output_config: { effort: "medium", format: betaZodOutputFormat(shape) },
      system,
      messages: [{ role: "user", content: material }],
    }).catch(explain);
    if (res.stop_reason !== "end_turn" || !res.parsed_output) throw noAnswer(res.stop_reason);
    return res.parsed_output;
  },
};
