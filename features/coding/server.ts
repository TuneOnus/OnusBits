import type { ServerRound } from "@/shared/server/round";
import { demoLine } from "./demo";
import { shape } from "./input";
import { getProblem } from "./problems";
import type { CodingWork } from "./types";

export const codingRound: ServerRound<CodingWork> = {
  shape,
  facts(topicId, { codeLang }) {
    const p = getProblem(topicId);
    if (!p) return null;
    return `<problem>
Title: ${p.title}
${p.statement.join("\n")}
Limits: ${p.limits.join("; ")}
Function: ${p.fn[codeLang]}(${p.params.join(", ")}) in ${codeLang}
</problem>
<private_notes>
Pattern: ${p.pattern.en}
Target: time ${p.time.best}, extra memory ${p.space.best}${p.time.fine ? ` (time ${p.time.fine.join(" or ")} is acceptable)` : ""}
Good follow-up questions: ${p.followUps.map((f) => f.en).join(" | ")}
Reference solution:
${p.solution[codeLang]}
</private_notes>`;
  },
  rules: `This is a coding interview.
- Never say the name of the pattern or the target complexity before the candidate gets there.
- Stage "explain": the candidate explains the approach before writing code. Get the idea, why it works, its time and memory cost, and one edge case. When that is clear, tell them to press Start coding.
- Stage "code": they are writing code. Answer briefly and let them work.
- Stage "discuss": the code was submitted. Talk about the result, then ask one follow-up at a time. After about three good exchanges, close politely and tell them to press Finish.`,
  now: (w) => `Code in the editor:\n${w.code}`,
  demo: (topicId, _work, stage, coach, turns) => demoLine(getProblem(topicId)!, coach, stage, turns),
  scores: {
    quality: "is the code readable: clear names, simple flow, no needless work? No code scores 0.",
    approach:
      "did they find the key idea themselves, explain why it works, and consider edge cases and cost? Hints used and skipping the explanation lower it.",
    communication: "was the explanation clear, ordered and complete, and did they answer what was asked?",
  },
  talkScores: ["approach", "communication"],
  result: (_topicId, { submission: s, ...w }) => `Code:\n${w.code}\n
${s ? `${s.passed} of ${s.total} tests passed. ${s.firstProblem} Claimed time ${s.time}, memory ${s.space}.` : "No code was submitted."}
Hints used: ${w.hintsUsed} of 3. Opened the solution: ${w.sawSolution ? "yes" : "no"}. Explained the approach before coding: ${w.explainedFirst ? "yes" : "no"}.
The tests and the complexity claim are scored separately, so don't score them again.`,
};
