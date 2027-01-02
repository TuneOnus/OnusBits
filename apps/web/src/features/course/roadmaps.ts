/** Job roads through the course: which stages to read, in order, and what to build after each one. */
export type Roadmap = { id: string; title: string; about: string; stages: number[] };

export const roadmaps: Roadmap[] = [
  { id: "agentic-ai-engineer", title: "Agentic AI Engineer", about: "Build applications that use models, your own data and tools.", stages: [1, 3, 4, 5, 6, 7, 8, 10, 13] },
  { id: "llmops-engineer", title: "AI Platform and LLMOps Engineer", about: "Ship AI applications, watch them and keep them safe and affordable.", stages: [1, 15, 8, 9, 11, 12, 10] },
  { id: "forward-deployed-engineer", title: "Forward Deployed AI Engineer", about: "Take a customer's problem to a working system, and explain the choices.", stages: [1, 3, 4, 5, 6, 8, 12, 13, 40] },
];

/** A checkpoint project for each stage: small enough to finish, and something to show in an interview. */
export const projects: Record<number, string> = {
  1: "A command line tool that reads a file, summarises it and has tests.",
  3: "A script that sends the same ten questions to a model and compares the answers.",
  4: "A service that turns a free text message into checked JSON and calls one tool.",
  5: "Question answering over your own documents, with the source shown for each answer.",
  6: "An agent with two tools that asks before it changes anything.",
  7: "The same agent with saved state, so that it can stop and go on later.",
  8: "Twenty test questions with expected answers, run after every change.",
  9: "A trace of each request with its steps, time taken and tokens used.",
  10: "Try to trick your own application with hidden instructions, then fix what worked.",
  11: "A pipeline that tests, builds a container and deploys, with a way back.",
  12: "Run one of your projects on a cloud service with a spending alert.",
  13: "A one page design for a support assistant: parts, costs, risks and how to measure it.",
  15: "A repository with branches, pull requests and a readable history.",
  40: "A design for a link shortener, explained aloud in 45 minutes.",
};
