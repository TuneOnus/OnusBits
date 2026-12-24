import type { Level } from "@/shared/types";
import type { Question, TalkTopic } from "../types";

// What a strong answer covers depends on the skill, so questions on one skill share it.
const skills: Record<string, Pick<Question, "points" | "ta">> = {
  Ownership: {
    points: ["A problem that was yours, or that you chose to make yours", "What you did yourself, step by step, with 'I'", "What changed afterwards, with a number if you have one"],
    ta: "யாரும் சொல்லாமலே நீங்க எடுத்து செஞ்ச வேலை. 'நாங்க' இல்ல, 'நான்' என்ன செஞ்சேன்னு சொல்லுங்க. முடிவை ஒரு number-ஓட சொல்லுங்க.",
  },
  Conflict: {
    points: ["The other person's view, told fairly", "How you talked it out: facts, a small test, or a third opinion", "The decision, and how you worked together after it"],
    ta: "மத்தவங்க பக்கத்தையும் நியாயமா சொல்லுங்க. எப்படி பேசி தீர்த்தீங்க, அதுக்கப்புறம் எப்படி சேர்ந்து வேலை பண்ணீங்கன்னு சொல்லுங்க.",
  },
  Failure: {
    points: ["A real mistake of yours, said plainly", "What you did in the first hours to limit the damage", "The habit or check that stops it from happening again"],
    ta: "உண்மையான ஒரு தப்பை நேரா ஒத்துக்கோங்க. உடனே என்ன செஞ்சீங்க, மறுபடி நடக்காம என்ன மாத்தினீங்கன்னு சொல்லுங்க.",
  },
  Adapting: {
    points: ["What changed and when you learned it", "What you stopped, kept or cut, and who you told", "The result, and what you would do sooner next time"],
    ta: "என்ன மாறுச்சு, எதை நிறுத்தினீங்க, எதை வெச்சீங்க, யார்கிட்ட சொன்னீங்கன்னு வரிசையா சொல்லுங்க.",
  },
  Learning: {
    points: ["Why you needed it, and by when", "How you learned: a small build, docs, asking someone", "The proof you had learned it: something that shipped"],
    ta: "ஏன் கத்துக்க வேண்டி வந்தது, எப்படி கத்துக்கிட்டீங்க, அதை வெச்சு என்ன செஞ்சு முடிச்சீங்கன்னு சொல்லுங்க.",
  },
  Pressure: {
    points: ["What was at stake, and the real deadline", "What you put first, and what you chose to leave out", "When you raised the risk, and to whom"],
    ta: "எவ்வளவு நேரம் இருந்தது, எதை முதல்ல எடுத்தீங்க, எதை விட்டீங்க, risk-ஐ எப்ப சொன்னீங்கன்னு சொல்லுங்க.",
  },
  Judgement: {
    points: ["What you knew, and what you didn't", "The options you compared, and why you chose one", "How you kept a way back if it went wrong"],
    ta: "தெரிஞ்சது எது, தெரியாதது எது, என்ன options இருந்தது, ஏன் ஒண்ணை தேர்ந்தெடுத்தீங்கன்னு சொல்லுங்க.",
  },
  Influence: {
    points: ["Who had to agree, and what they cared about", "The evidence you brought: a demo, numbers, a user's words", "What they decided, even if it wasn't your idea"],
    ta: "யார் ஒத்துக்கணும், அவங்களுக்கு என்ன முக்கியம், நீங்க என்ன ஆதாரம் காட்டினீங்கன்னு சொல்லுங்க.",
  },
  Mentoring: {
    points: ["What the person found hard", "What you did over weeks, not one talk", "What they can now do without you"],
    ta: "அவங்களுக்கு எது கஷ்டமா இருந்தது, நீங்க எப்படி உதவினீங்க, இப்ப அவங்க தனியா என்ன செய்றாங்கன்னு சொல்லுங்க.",
  },
  Direction: {
    points: ["The problem behind the plan, not only the plan", "How you split the work and made trade-offs across teams", "How you measured whether it worked"],
    ta: "திட்டத்துக்கு பின்னாடி இருக்கிற பிரச்சினை, வேலையை எப்படி பிரிச்சீங்க, வெற்றியை எப்படி அளந்தீங்கன்னு சொல்லுங்க.",
  },
  People: {
    points: ["What you saw, with an example and not a label", "The conversation itself: what you said and heard", "The follow-up, and how it ended for the person and the team"],
    ta: "என்ன கவனிச்சீங்கன்னு ஒரு உதாரணத்தோட சொல்லுங்க. நேரா என்ன பேசினீங்க, அதுக்கப்புறம் என்ன ஆச்சுன்னு சொல்லுங்க.",
  },
  "Using AI": {
    points: ["The task, and why AI suited it or didn't", "How you checked its output: tests, reading, a second source", "What you kept in your own hands: private data, the final decision"],
    ta: "எந்த வேலைக்கு AI use பண்ணீங்க, அது சொன்னதை எப்படி சரிபார்த்தீங்க, எதை AI-கிட்ட விடலன்னு சொல்லுங்க.",
  },
  Motivation: {
    points: ["One true reason that fits this role", "Something you have built or learned that shows it", "What you want to be better at in two years"],
    ta: "இந்த வேலைக்கு பொருந்துற ஒரு உண்மையான காரணம், அதை காட்டுற நீங்க செஞ்ச ஒரு விஷயம், அடுத்து என்ன கத்துக்கணும்னு சொல்லுங்க.",
  },
};

// Who gets asked: f first job, m mid level, s senior, t staff, e engineering manager.
const bank: [who: string, skill: string, en: string, ta: string][] = [
  ["f", "Motivation", "Why do you want to work in software, and why now?", "Software வேலைக்கு ஏன் வரணும்னு நினைக்கிறீங்க? ஏன் இப்ப?"],
  ["fms", "Motivation", "Walk me through your background, and stop at the work you are proudest of.", "உங்களை பத்தி சொல்லுங்க. உங்களுக்கு ரொம்ப பெருமையான வேலையில நிறுத்துங்க."],
  ["f", "Learning", "Tell me about a project you built outside your syllabus. What was the hardest part?", "பாடத்துக்கு வெளியே நீங்க செஞ்ச ஒரு project பத்தி சொல்லுங்க. எது ரொம்ப கஷ்டமா இருந்தது?"],
  ["fm", "Learning", "Tell me about a time you had to become useful with something new within days.", "சில நாட்கள்லயே புதுசா ஒண்ணை கத்துக்கிட்டு வேலை செய்ய வேண்டிய சூழ்நிலை பத்தி சொல்லுங்க."],
  ["fm", "Failure", "Tell me about something you broke. How did you find out, and what did you do next?", "நீங்க உடைச்ச ஒரு விஷயம் பத்தி சொல்லுங்க. எப்படி தெரிஞ்சது, அடுத்து என்ன செஞ்சீங்க?"],
  ["f", "Conflict", "In a team project, somebody didn't do their share. What did you do?", "ஒரு team project-ல ஒருத்தர் அவர் பங்கை செய்யல. நீங்க என்ன செஞ்சீங்க?"],
  ["f", "Pressure", "Tell me about a week when exams, a project and something else all landed together.", "Exam, project, வேற வேலை எல்லாம் ஒரே வாரத்துல வந்தப்ப எப்படி சமாளிச்சீங்க?"],
  ["m", "Ownership", "Tell me about a bug or gap nobody was assigned to, that you closed anyway.", "யாருக்கும் ஒதுக்காத ஒரு bug-ஐ நீங்களா எடுத்து முடிச்ச அனுபவம் சொல்லுங்க."],
  ["ms", "Adapting", "Tell me about a feature whose requirements changed after you had started building it.", "பாதி build பண்ணின பிறகு requirements மாறின ஒரு feature பத்தி சொல்லுங்க."],
  ["m", "Conflict", "A reviewer kept rejecting your approach. How did it end?", "Reviewer உங்க approach-ஐ திரும்ப திரும்ப reject பண்ணினார். கடைசியா எப்படி முடிஞ்சது?"],
  ["ms", "Pressure", "Tell me about a release you were not sure would be ready. What did you do about it?", "சரியான நேரத்துக்கு முடியுமான்னு சந்தேகமா இருந்த ஒரு release பத்தி சொல்லுங்க. என்ன செஞ்சீங்க?"],
  ["ms", "Judgement", "Tell me about a technical choice you made without enough information.", "போதுமான தகவல் இல்லாம நீங்க எடுத்த ஒரு technical முடிவு பத்தி சொல்லுங்க."],
  ["fmste", "Using AI", "Tell me about a piece of work where AI helped you, and a moment when it misled you.", "AI உதவின ஒரு வேலையையும், அது உங்களை தப்பா கொண்டு போன ஒரு தருணத்தையும் சொல்லுங்க."],
  ["ms", "Using AI", "When do you decide not to use an AI tool, even though it would be faster?", "வேகமா முடியும்னாலும், எப்ப AI tool வேண்டாம்னு முடிவு பண்ணுவீங்க?"],
  ["s", "Failure", "Tell me about an incident in production that you led. What did you change after it?", "Production-ல நீங்க முன்னின்று சரி செஞ்ச ஒரு incident பத்தி சொல்லுங்க. அதுக்கப்புறம் என்ன மாத்தினீங்க?"],
  ["st", "Influence", "Tell me about a time you changed a decision made by someone more senior.", "உங்களை விட senior ஒருத்தர் எடுத்த முடிவை நீங்க மாத்தின அனுபவம் சொல்லுங்க."],
  ["st", "Mentoring", "Tell me about someone who became better at their work because of you.", "உங்களால வேலையில முன்னேறின ஒருத்தர் பத்தி சொல்லுங்க."],
  ["s", "Ownership", "Tell me about old code you made healthier while still shipping features.", "Features-ஐயும் கொடுத்துக்கிட்டே பழைய code-ஐ நீங்க சீர் பண்ணின அனுபவம் சொல்லுங்க."],
  ["st", "Conflict", "Two teams wanted opposite things from your system. How did you settle it?", "உங்க system-ல ரெண்டு team எதிர் எதிரா கேட்டாங்க. எப்படி தீர்த்தீங்க?"],
  ["t", "Direction", "Tell me about a direction you set that several teams followed.", "பல teams பின்பற்றின ஒரு technical direction-ஐ நீங்க எப்படி உருவாக்கினீங்க?"],
  ["t", "Direction", "Tell me about something you persuaded people to stop building.", "எல்லாரும் build பண்ணிட்டு இருந்த ஒண்ணை நிறுத்த வெச்ச அனுபவம் சொல்லுங்க."],
  ["t", "Judgement", "Tell me about a bet that looked wrong for months. Why did you stay, or leave?", "பல மாசம் தப்பா தெரிஞ்ச ஒரு முடிவுல ஏன் தொடர்ந்தீங்க, இல்ல ஏன் விட்டீங்க?"],
  ["t", "Failure", "Tell me about an architecture you designed that you would not design again.", "நீங்க design பண்ணின, ஆனா மறுபடி அப்படி பண்ண மாட்டீங்கங்கிற ஒரு architecture பத்தி சொல்லுங்க."],
  ["e", "People", "Tell me about a hard conversation with someone on your team about their work.", "உங்க team-ல ஒருத்தர்கிட்ட அவர் வேலை பத்தி கஷ்டமான ஒரு பேச்சு பேசின அனுபவம் சொல்லுங்க."],
  ["e", "People", "Tell me about a strong engineer you were about to lose. What did you do?", "நல்ல engineer ஒருத்தர் வேலையை விட இருந்தப்ப நீங்க என்ன செஞ்சீங்க?"],
  ["e", "People", "Tell me about a hire that didn't work out. What do you check now?", "சரியா அமையாத ஒரு hiring பத்தி சொல்லுங்க. இப்ப என்ன சரிபார்ப்பீங்க?"],
  ["e", "Direction", "How did you decide what your team would not do last quarter?", "போன quarter-ல உங்க team எதை செய்யக்கூடாதுன்னு எப்படி முடிவு பண்ணீங்க?"],
  ["e", "Pressure", "Your team is late and leadership wants the date. Tell me about a time like that.", "Team தாமதம், மேல இருந்து தேதி கேக்கிறாங்க. அப்படி ஒரு சூழ்நிலையை சொல்லுங்க."],
];

const questions = bank.map(([who, skill, en, ta]) => ({ who, q: { skill, ask: { en, ta }, ...skills[skill] } satisfies Question }));

const role = (who: string, id: string, title: string, level: Level, count: number): TalkTopic => ({
  id, title, level, count, minutes: count * 6, group: "By role", about: `${count} questions, drawn fresh each time`,
  pool: questions.filter((x) => x.who.includes(who)).map((x) => x.q),
});

const oneSkill = (skill: string): TalkTopic => {
  const pool = questions.filter((x) => x.q.skill === skill).map((x) => x.q);
  return { id: skill.toLowerCase().replace(" ", "-"), title: skill, level: "Easy", count: 1, minutes: 6, group: "One skill", about: "One question on this skill alone", pool };
};

export const behavioral: TalkTopic[] = [
  role("f", "first-job", "First job", "Easy", 3),
  role("m", "mid", "Mid-level engineer", "Medium", 3),
  role("s", "senior", "Senior engineer", "Medium", 4),
  role("t", "staff", "Staff engineer", "Hard", 5),
  role("e", "manager", "Engineering manager", "Hard", 4),
  ...Object.keys(skills).map(oneSkill),
];
