import { z } from "zod";
import { ai } from "@/config/ai";
import { badKey, busy, failed, noAnswer, OutOfQuota, type Provider, spoken, START, unreachable } from "./provider";

type Answer = {
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  promptFeedback?: { blockReason?: string };
};

async function ask(system: string, contents: { role: "user" | "model"; text: string }[], generationConfig: object): Promise<string> {
  const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const send = () =>
    fetch(`${base}/v1beta/models/${ai.model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": ai.key() },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: contents.map(({ role, text }) => ({ role, parts: [{ text }] })),
        generationConfig,
      }),
    }).catch(() => { throw unreachable(); });
  let res = await send();
  if (res.status >= 500) res = await send();
  if (!res.ok) {
    const why = await res.text();
    if (res.status === 429) throw /per_?day/i.test(why) ? new OutOfQuota() : busy();
    if (res.status === 401 || res.status === 403 || /API_KEY_INVALID/.test(why)) throw badKey("GEMINI_API_KEY");
    throw failed(res.status);
  }
  const data = (await res.json()) as Answer;
  const best = data.candidates?.[0];
  const text = (best?.content?.parts ?? []).flatMap((p) => (p.text && !p.thought ? [p.text] : [])).join("").trim();
  if (best?.finishReason !== "STOP" || !text) throw noAnswer(best?.finishReason ?? data.promptFeedback?.blockReason);
  return text;
}

export const gemini: Provider = {
  say: (system, turns, now) =>
    ask(
      system,
      [
        { role: "user", text: START },
        ...turns.map((t) => ({ role: t.who === "interviewer" ? ("model" as const) : ("user" as const), text: spoken(t) })),
        { role: "user", text: now },
      ],
      { maxOutputTokens: 4_000, thinkingConfig: { thinkingLevel: "LOW" } },
    ),
  async judge(system, material, shape) {
    const { $schema: _, ...schema } = z.toJSONSchema(shape);
    const text = await ask(system, [{ role: "user", text: material }], {
      maxOutputTokens: 16_000,
      thinkingConfig: { thinkingLevel: "MEDIUM" },
      responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } },
    });
    try {
      return shape.parse(JSON.parse(text));
    } catch {
      throw noAnswer("wrong shape");
    }
  },
};
