export type Review = {
  scores: Record<string, number>;
  summary: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
  answers: { question: string; feedback: string; better: string }[];
};
