import type { ServerRound } from "@/shared/server/round";
import { demoLine } from "./demo";
import { flows } from "./flows";
import { shape } from "./input";
import { boardText, checkBoard } from "./rules";
import { getTopic } from "./topics";
import type { DesignWork } from "./types";

export const designRound: ServerRound<DesignWork> = {
  shape,
  facts(topicId) {
    const t = getTopic(topicId);
    return t ? `<brief>
${t.title}
${t.brief.join("\n")}
Numbers: ${t.numbers.join("; ")}
</brief>
<private_notes>
One strong design: ${t.walk.join(" ")}
Deeper questions to choose from: ${t.deeper.join(" | ")}
</private_notes>` : null;
  },
  rules: `This is a system design interview. The candidate draws parts and arrows on a board; <now> describes it in words.
- Stage "scope": let them ask questions and state what matters, and get a rough estimate of the load. Answer their questions from the brief, or make a sensible choice and say so. Then tell them to press Start drawing.
- Stage "draw": they are drawing. Answer briefly. If they go quiet on something important, ask why a part is there or what happens when it fails.
- Stage "deep": the board was submitted. Go into the two or three weakest places on their own board, one question at a time. Then tell them to press Finish.
- Accept any design that meets the brief. The private notes are one good answer, not the only one.`,
  now: (w) => `${boardText(w)}\nTheir notes: ${w.notes || "(none)"}`,
  demo: (topicId, _work, stage, coach, turns) => demoLine(getTopic(topicId)!, coach, stage, turns),
  scores: {
    works: "does the design do everything in the brief, from start to finish?",
    scale: "does it hold at the given numbers? Do they know which part breaks first?",
    reliability: "what happens when parts fail, messages repeat or data disagrees?",
    cost: "is it as simple and cheap as the brief allows? Parts without a reason lower it.",
    communication: "did they clarify, think aloud in order and explain trade-offs?",
  },
  talkScores: ["communication"],
  checklist: (topicId) => [...flows[topicId].must, ...flows[topicId].stories.map((s) => `Scenario: ${s}`)],
  result: (topicId, w) => `${boardText(w)}
Their notes: ${w.notes || "(none)"}
Hints used: ${w.hintsUsed}.
The app checks these separately, so don't score them again:
${checkBoard(getTopic(topicId)!, w).map((c) => `${c.ok ? "yes" : "no"}: ${c.say}`).join("\n")}`,
};
