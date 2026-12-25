export type Turn = { who: 'candidate' | 'interviewer'; text: string };
export type Prompt = {
  id: string;
  title: string;
  track: string;
  prompt: string;
  tamil: string;
  review: string[];
  reviewTa: string[];
};
export type Review = {
  summary: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
  scores: Record<string, number>;
};
export const maxAnswers = 3;
export function interviewPayload(q: Prompt, tamil: boolean, turns: Turn[]) {
  const [track, topicId] = q.id.split('/');
  if (!topicId || !['behavior', 'tech'].includes(track)) throw Error('Choose a spoken question.');
  return {
    kind: track === 'tech' ? 'tech-talk' : 'behavioral',
    topicId,
    coach: tamil ? 'ta' : 'en',
    company: '',
    mode: 'interview',
    turns,
    work: {
      questions: [
        {
          skill: q.title.slice(0, 60),
          ask: { en: q.prompt, ta: q.tamil },
          points: q.review,
          ta: q.reviewTa[0],
        },
      ],
      at: 0,
      answers: [],
      answered: turns.some((t) => t.who === 'candidate') ? 1 : 0,
      context: '',
    },
  };
}
export function followUp(story: boolean, tamil: boolean, index: number) {
  const prompts = story
    ? [
        [
          'Which decision was yours, and why did you make it?',
          'நீங்கள் எடுத்த முடிவு என்ன? ஏன் அந்த முடிவை எடுத்தீர்கள்?',
        ],
        ['What changed as a result? How did you know?', 'அதன் விளைவு என்ன? அதை எப்படி அறிந்தீர்கள்?'],
      ]
    : [
        [
          'Can you show how that works with a concrete example?',
          'ஓர் உதாரணத்துடன் இது எப்படி வேலை செய்கிறது என்று விளக்க முடியுமா?',
        ],
        [
          'Where might that approach fail, and how would you detect it?',
          'இந்த அணுகுமுறை எங்கே தோல்வியடையலாம்? அதை எப்படி கண்டறிவீர்கள்?',
        ],
      ];
  return prompts[index]?.[tamil ? 1 : 0];
}
