import type { Coach, Turn } from "@/shared/types";
import type { Problem } from "./types";

// A fixed script for trying the app without an API key. It does not understand the answers.
const lines = {
  start: {
    en: "Hello, welcome. Take a minute to read the problem. Then tell me in your own words how you would solve it, before you write any code.",
    ta: "வணக்கம், வாங்க. ஒரு நிமிஷம் problem-ஐ படிங்க. Code எழுதுறதுக்கு முன்னாடி, எப்படி solve பண்ணுவீங்கன்னு உங்க வார்த்தையில சொல்லுங்க.",
  },
  cost: {
    en: "Okay. How long would that take on a very large input, and how much extra memory does it need?",
    ta: "சரி. Input ரொம்ப பெருசா இருந்தா இது எவ்வளவு நேரம் எடுக்கும்? Extra memory எவ்வளவு வேணும்?",
  },
  edge: {
    en: "Which unusual input would you test first? After you answer, press Start coding.",
    ta: "எந்த வித்தியாசமான input-ஐ முதல்ல test பண்ணுவீங்க? சொல்லிட்டு, Start coding-ஐ அழுத்துங்க.",
  },
  go: { en: "Good, go ahead. Press Start coding.", ta: "சரி, ஆரம்பிங்க. Start coding-ஐ அழுத்துங்க." },
  coding: {
    en: "I'm following. Keep telling me what you are writing and why.",
    ta: "கவனிச்சுட்டு இருக்கேன். என்ன எழுதுறீங்க, ஏன்னு சொல்லிக்கிட்டே எழுதுங்க.",
  },
  passed: { en: "All the tests pass.", ta: "எல்லா tests-ம் pass ஆயிடுச்சு." },
  failed: {
    en: "Some tests don't pass yet. Look at the first one that fails. What does your code do with that input?",
    ta: "சில tests இன்னும் pass ஆகல. முதல்ல fail ஆனதை பாருங்க. அந்த input-க்கு உங்க code என்ன பண்ணுது?",
  },
  end: {
    en: "Thank you, that is everything from my side. Press Finish to see your score.",
    ta: "நன்றி, என் பக்கம் இவ்வளவு தான். Finish-ஐ அழுத்தி உங்க score-ஐ பாருங்க.",
  },
};

export function demoLine(p: Problem, coach: Coach, stage: string, turns: Turn[]): string {
  const last = turns.at(-1);
  if (!last) return lines.start[coach];
  if (last.who === "event" && last.text.startsWith("Submitted"))
    return last.text.includes("All tests passed") ? `${lines.passed[coach]} ${p.followUps[0][coach]}` : lines.failed[coach];
  if (stage === "explain") {
    const answers = turns.filter((t) => t.who === "candidate").length;
    return (answers === 1 ? lines.cost : answers === 2 ? lines.edge : lines.go)[coach];
  }
  if (stage === "code") return lines.coding[coach];
  const said = (q: string) => turns.some((t) => t.who === "interviewer" && t.text.includes(q));
  const next = p.followUps.find((f) => !said(f[coach]));
  return next ? next[coach] : lines.end[coach];
}
