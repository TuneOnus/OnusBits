import type { Both, Coach, Turn } from "@/shared/types";

// A fixed script for trying the app without an API key. It does not understand the answers.
const lines: Record<"start" | "things" | "write" | "writing" | "change" | "why" | "end", Both> = {
  start: { en: "Hello, welcome. Read the brief. What would you like to ask me about it first?", ta: "வணக்கம், வாங்க. Brief-ஐ படிங்க. முதல்ல என்கிட்ட என்ன கேக்கணும்?" },
  things: { en: "Which classes do you see, and what is each one responsible for?", ta: "எந்த classes வேணும்? ஒவ்வொண்ணும் எதுக்கு பொறுப்பு?" },
  write: { en: "Good. Press Start writing.", ta: "சரி. Start writing-ஐ அழுத்துங்க." },
  writing: { en: "I'm following. Which part of this is most likely to change later?", ta: "கவனிச்சுட்டு இருக்கேன். இதுல எது பின்னாடி மாற அதிக வாய்ப்பு இருக்கு?" },
  change: { en: "The requirements have just changed. Read them on the left. Which classes do you need to touch, and which stay the same?", ta: "Requirements இப்ப மாறிடுச்சு, இடது பக்கம் பாருங்க. எந்த classes மாறணும், எது அப்படியே இருக்கும்?" },
  why: { en: "Why did you put that there and not in another class?", ta: "அதை ஏன் வேற class-ல வைக்காம அங்க வெச்சீங்க?" },
  end: { en: "Thank you. Finish the code, then press Finish.", ta: "நன்றி. Code-ஐ முடிச்சுட்டு Finish-ஐ அழுத்துங்க." },
};

export function demoLine(coach: Coach, stage: string, turns: Turn[]) {
  const answers = turns.slice(turns.findLastIndex((x) => x.who === "event") + 1).filter((x) => x.who === "candidate").length;
  if (stage === "ask") return lines[answers === 0 ? "start" : answers === 1 ? "things" : "write"][coach];
  if (stage === "write") return lines.writing[coach];
  return lines[answers === 0 ? "change" : answers === 1 ? "why" : "end"][coach];
}
