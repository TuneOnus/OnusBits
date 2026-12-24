import type { Question } from "@/features/talk";
import { compare } from "./honest";

const cut = (s: string) => (s.length > 220 ? `${s.slice(0, 220)}…` : s);

/** Questions made from the person's own lines and the job, without any AI. */
export function questionsFrom(lines: string[], job: string): Question[] {
  const claims = lines.filter((l) => l.split(" ").length >= 7);
  const weight = (l: string) => compare(job, [l]).found.length * 2 + (/\d/.test(l) ? 1 : 0);
  const best = [...claims].sort((a, b) => weight(b) - weight(a)).slice(0, 3);
  const missing = compare(job, lines).missing.slice(0, 2);
  return [
    {
      skill: "Introduction",
      ask: { en: "Tell me about yourself, and why this job fits you.", ta: "உங்களை பத்தி சொல்லுங்க. இந்த வேலை உங்களுக்கு ஏன் பொருந்தும்?" },
      points: ["Two or three sentences on what you do now", "One piece of work that matches this job", "Why this job, in your own words"],
      ta: "இப்ப என்ன செய்றீங்க, இந்த வேலைக்கு பொருந்துற ஒரு வேலை, ஏன் இந்த job. ஒரு நிமிஷத்துல முடிக்கணும்.",
    },
    ...best.map((l, i) => ({
      skill: "From your resume",
      ask: {
        en: `Your resume says: "${cut(l)}" ${["What did you do yourself there, and how did you know it worked?", "What was the hardest part, and what else did you try?", "If you did it again today, what would you change?"][i]}`,
        ta: `உங்க resume-ல இருக்கு: "${cut(l)}" ${["அதுல நீங்க என்ன செஞ்சீங்க? அது சரியா வேலை செஞ்சதுன்னு எப்படி தெரிஞ்சது?", "அதுல எது ரொம்ப கஷ்டமா இருந்தது? வேற என்ன முயற்சி பண்ணீங்க?", "இன்னைக்கு மறுபடி செஞ்சா என்ன மாத்துவீங்க?"][i]}`,
      },
      points: ["The problem before you started", "Your own part, with one technical detail", "The result, and how it was measured"],
      ta: "ஆரம்பத்துல என்ன பிரச்சினை, நீங்க செஞ்சது என்ன, முடிவை எப்படி அளந்தீங்க. Resume-ல இருக்கிறதை விட ஒரு படி ஆழமா சொல்லுங்க.",
    })),
    ...missing.map((m) => ({
      skill: "A gap",
      ask: { en: `The job asks for ${m}, and your resume doesn't mention it. What is the closest thing you have done?`, ta: `இந்த job-க்கு ${m} வேணும், உங்க resume-ல அது இல்ல. அதுக்கு பக்கத்துல நீங்க செஞ்சது என்ன?` },
      points: ["Say plainly that you haven't used it, if that is true", "The nearest thing you know, and what carries over", "How you would learn the rest, with a small first step"],
      ta: "தெரியாதுன்னா நேரா சொல்லுங்க. பக்கத்துல தெரிஞ்ச ஒண்ணை சொல்லி, மீதியை எப்படி கத்துப்பீங்கன்னு சொல்லுங்க.",
    })),
  ];
}
