export type Review = {
  scores: Record<string, number>;
  summary: string;
  strengths: string[];
  improvements: string[];
  sampleAnswer: string;
  checks: { say: string; state: "met" | "partly" | "missed"; why: string; quote: string }[];
  answers: { question: string; score: number; feedback: string; better: string }[];
};
