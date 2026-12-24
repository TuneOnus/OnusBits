import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { ai } from "@/config/ai";
import type { Coach, Turn } from "../types";

// The only file that knows which AI company answers. Every kind of round goes through `say` and `judge`.

let client: Anthropic | undefined;
const claude = () => (client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 }));

// If the safety check declines a request, the API retries it on another model.
const fallback = ai.model.includes("haiku")
  ? {}
  : { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const };

export const language = (coach: Coach) =>
  coach === "ta"
    ? "Speak simple everyday spoken Tamil in Tamil script, the way a friendly senior engineer in Chennai talks. Keep technical words in English letters (array, hash map, time complexity). The candidate may answer in Tamil, English or a mix."
    : "Speak simple, clear English suited to an Indian engineer. The candidate may mix in Tamil.";

function toMessages(turns: Turn[]): Anthropic.Beta.BetaMessageParam[] {
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    { role: "user", content: "<event>The candidate joined the interview and can see the problem.</event>" },
  ];
  for (const t of turns)
    messages.push(
      t.who === "interviewer"
        ? { role: "assistant", content: t.text }
        : { role: "user", content: t.who === "event" ? `<event>${t.text}</event>` : t.text },
    );
  return messages;
}

export class NoAnswer extends Error {}

/** The interviewer's next spoken line. */
export async function say(system: string, turns: Turn[], now: string): Promise<string> {
  const res = await claude().beta.messages.create({
    ...fallback,
    model: ai.model,
    max_tokens: 4_000,
    output_config: { effort: "low" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [...toMessages(turns), { role: "user", content: now }],
  });
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(" ").trim();
  if (res.stop_reason !== "end_turn" || !text) throw new NoAnswer(String(res.stop_reason));
  return text;
}

/** An assessment in a fixed shape. */
export async function judge<T extends z.ZodType>(system: string, interview: string, shape: T): Promise<z.infer<T>> {
  const res = await claude().beta.messages.parse({
    ...fallback,
    model: ai.model,
    max_tokens: 12_000,
    output_config: { effort: "medium", format: betaZodOutputFormat(shape) },
    system,
    messages: [{ role: "user", content: interview }],
  });
  if (res.stop_reason !== "end_turn" || !res.parsed_output) throw new NoAnswer(String(res.stop_reason));
  return res.parsed_output;
}

// What to tell the person. The details stay in the server log, never the key.
export function explainError(e: unknown): [number, string] {
  if (e instanceof NoAnswer) return [502, "The interviewer had no answer this time. Try again."];
  if (e instanceof Anthropic.AuthenticationError) return [502, "The API key was not accepted. Check ANTHROPIC_API_KEY."];
  if (e instanceof Anthropic.RateLimitError) return [503, "The AI service is busy or its limit is used up. Try again in a minute."];
  if (e instanceof Anthropic.APIConnectionError) return [504, "The AI service didn't answer. Check the connection and try again."];
  if (e instanceof Anthropic.APIError) return [502, `The AI service returned an error (${e.status ?? "unknown"}). Try again.`];
  return [500, "Something went wrong on the server. Try again."];
}
