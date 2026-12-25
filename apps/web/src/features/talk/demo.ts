import type { Both, Coach, Turn } from "@/shared/types";
import type { TalkWork } from "./types";

// A fixed script for trying the app without an API key. It does not understand the answers.
const hello: Both = { en: "Hello, welcome. Take your time with each question.", ta: "வணக்கம், வாங்க. ஒவ்வொரு கேள்விக்கும் நேரம் எடுத்துக்கோங்க." };
const more: Record<"story" | "tech", Both[]> = {
  story: [
    { en: "What did you do yourself, and what did others do?", ta: "அதுல நீங்க என்ன செஞ்சீங்க, மத்தவங்க என்ன செஞ்சாங்க?" },
    { en: "How did it end? Give me a number if you have one.", ta: "கடைசியா என்ன ஆச்சு? ஒரு number இருந்தா சொல்லுங்க." },
  ],
  tech: [
    { en: "Give me an example from something you have built or used.", ta: "நீங்க build பண்ணின, இல்ல use பண்ணின ஒரு உதாரணம் சொல்லுங்க." },
    { en: "What could go wrong with that, and how would you notice?", ta: "அதுல என்ன தப்பாகலாம்? அதை எப்படி கண்டுபிடிப்பீங்க?" },
  ],
};
const next: Both = { en: "Thank you. Press Next question when you are ready.", ta: "நன்றி. தயாரானதும் Next question-ஐ அழுத்துங்க." };
const end: Both = { en: "Thank you, that was my last question. Press Finish.", ta: "நன்றி, இது தான் கடைசி கேள்வி. Finish-ஐ அழுத்துங்க." };

export function demoLine(style: "story" | "tech", w: TalkWork, coach: Coach, turns: Turn[]) {
  const ask = w.questions[Math.min(w.at, w.questions.length - 1)].ask[coach];
  if (!turns.length) return `${hello[coach]} ${ask}`;
  const answers = turns.slice(turns.findLastIndex((t) => t.who === "event") + 1).filter((t) => t.who === "candidate").length;
  if (!answers) return ask;
  return (more[style][answers - 1] ?? (w.at + 1 < w.questions.length ? next : end))[coach];
}
