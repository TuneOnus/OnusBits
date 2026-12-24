import type { ServerRound } from "@/shared/server/round";
import { demoLine } from "./demo";
import { shape } from "./input";
import { getTopic } from "./topics";
import type { ClassWork } from "./types";

export const classesRound: ServerRound<ClassWork> = {
  shape,
  facts(topicId, w) {
    const t = getTopic(topicId);
    return t ? `<brief>
${t.title}
${t.brief.join("\n")}
It must: ${t.must.join("; ")}
Part 2, shown to the candidate only after the first version: ${t.change.join(" ")}
Language: ${w.lang}
</brief>
<private_notes>
One good shape: ${t.shape.join(" ")}
</private_notes>` : null;
  },
  rules: `This is a low-level design interview: classes, their duties and how they work together. The code is read, not run.
- Stage "ask": answer their questions about the brief, then ask which classes they see and what each is responsible for. Then tell them to press Start writing.
- Stage "write": they are writing the first version. Answer briefly and let them work.
- Stage "change": part 2 has opened. Ask which classes must change and which stay, then ask about one weak place in their code at a time. Then tell them to press Finish.
- Never mention part 2 before it opens. Accept any design that keeps duties clear; the notes are one good answer. Small syntax slips don't matter.`,
  now: (w) => `${w.first && `First version:\n${w.first}\n\n`}Code now:\n${w.code}`,
  demo: (_topicId, _work, stage, coach, turns) => demoLine(coach, stage, turns),
  scores: {
    meets: "would this code do what the brief asks? No code scores 0. Code that would clearly fail lowers it.",
    duties: "does each class have one clear duty, with the right data and names? Neither one giant class nor needless layers.",
    change: "how well did the first version take part 2? Reward small, local changes. If part 2 wasn't reached, score at most 30.",
    communication: "did they ask useful questions and explain why things are where they are?",
  },
  talkScores: ["communication"],
  checklist: (topicId, w) => {
    const t = getTopic(topicId)!;
    return [...t.must, ...t.scenarios.map((s) => `Scenario: ${s}`), ...(w.first ? t.change.map((c) => `Part 2: ${c}`) : [])];
  },
  result: (_topicId, w) => `${w.first ? `First version:\n${w.first}\n\nAfter part 2:\n${w.code}` : `Part 2 was not opened.\nCode:\n${w.code}`}\nHints used: ${w.hintsUsed} of 3.`,
};
