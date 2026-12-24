import type { Both, Coach, Turn } from "@/shared/types";
import type { DesignTopic } from "./types";

// A fixed script for trying the app without an API key. It does not understand the answers.
const lines: Record<"start" | "numbers" | "draw" | "drawing" | "end", Both> = {
  start: {
    en: "Hello, welcome. Read the brief first. Which parts of it matter most, and what would you ask me before designing?",
    ta: "வணக்கம், வாங்க. முதல்ல brief-ஐ படிங்க. இதுல எது ரொம்ப முக்கியம்? Design பண்றதுக்கு முன்னாடி என்ன கேப்பீங்க?",
  },
  numbers: {
    en: "Work out roughly how much traffic and storage that means, at the busiest moment.",
    ta: "ரொம்ப busy-ஆன நேரத்துல எவ்வளவு traffic, எவ்வளவு storage வரும்னு தோராயமா கணக்கு போடுங்க.",
  },
  draw: { en: "Good. Press Start drawing, and talk while you draw.", ta: "சரி. Start drawing-ஐ அழுத்துங்க. வரையும்போது பேசிக்கிட்டே வரைங்க." },
  drawing: { en: "I'm following. Why did you choose that part?", ta: "கவனிச்சுட்டு இருக்கேன். அந்த part-ஐ ஏன் தேர்ந்தெடுத்தீங்க?" },
  end: { en: "Thank you, that is everything. Press Finish to see how the board did.", ta: "நன்றி, இவ்வளவு தான். Finish-ஐ அழுத்தி board எப்படி இருக்குன்னு பாருங்க." },
};

export function demoLine(t: DesignTopic, coach: Coach, stage: string, turns: Turn[]) {
  const answers = turns.filter((x) => x.who === "candidate").length;
  if (stage === "scope") return lines[answers === 0 ? "start" : answers === 1 ? "numbers" : "draw"][coach];
  if (stage === "draw") return lines.drawing[coach];
  return t.deeper.find((q) => !turns.some((x) => x.text === q)) ?? lines.end[coach];
}
