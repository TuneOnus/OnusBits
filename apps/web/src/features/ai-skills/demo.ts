import type { Both, Coach, Turn } from "@/shared/types";

// A fixed script for trying the app without an API key. It does not understand the answers.
type Script = { first: Both; then: Both[]; after: Both[] };
const end: Both = { en: "Thank you, that is everything. Press Finish.", ta: "நன்றி, இவ்வளவு தான். Finish-ஐ அழுத்துங்க." };

export const reviewScript: Script = {
  first: {
    en: "Hello, welcome. An assistant wrote this change. Review it as if you had to support it at night. What do you check first?",
    ta: "வணக்கம், வாங்க. இந்த change-ஐ AI எழுதிச்சு. ராத்திரி இது உடைஞ்சா நீங்க தான் பாக்கணும்னு நினைச்சு review பண்ணுங்க. முதல்ல எதை பாப்பீங்க?",
  },
  then: [{ en: "Which input would you try to break it with?", ta: "எந்த input கொடுத்தா இது உடையும்?" }],
  after: [
    { en: "Which of your comments is the most serious, and how would you explain it to someone who isn't an engineer?", ta: "உங்க comments-ல எது ரொம்ப முக்கியம்? Engineer இல்லாத ஒருத்தருக்கு அதை எப்படி விளக்குவீங்க?" },
    { en: "The author says the tests pass, so it can go in. What do you answer?", ta: "'Tests pass ஆகுது, merge பண்ணலாம்'னு சொல்றாங்க. என்ன சொல்வீங்க?" },
  ],
};
export const buildScript: Script = {
  first: {
    en: "Hello, welcome. Before you ask the assistant for anything, tell me your plan. What will you ask first, and how will you check it?",
    ta: "வணக்கம், வாங்க. Assistant-கிட்ட கேக்கிறதுக்கு முன்னாடி உங்க plan சொல்லுங்க. முதல்ல என்ன கேப்பீங்க, அதை எப்படி சரிபார்ப்பீங்க?",
  },
  then: [{ en: "What do you not trust about its last answer?", ta: "அது கடைசியா சொன்னதுல எதை நீங்க நம்பல?" }],
  after: [
    { en: "Explain one line that the assistant wrote and you kept. Why is it right?", ta: "Assistant எழுதி, நீங்க வெச்சுக்கிட்ட ஒரு வரியை விளக்குங்க. அது ஏன் சரி?" },
    { en: "What would you do yourself next time, and what would you still hand over?", ta: "அடுத்த தடவை எதை நீங்களே செய்வீங்க, எதை assistant-கிட்ட கொடுப்பீங்க?" },
  ],
};

export function demoLine(s: Script, coach: Coach, stage: string, turns: Turn[]) {
  if (!turns.length) return s.first[coach];
  const asked = (b: Both) => turns.some((t) => t.text === b[coach]);
  return ((stage === "after" ? s.after : s.then).find((b) => !asked(b)) ?? (stage === "after" ? end : s.then.at(-1)!))[coach];
}
