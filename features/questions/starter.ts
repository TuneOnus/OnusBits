import aiBuild from "@/services/api/seed/ai-build.json";
import behavioral from "@/services/api/seed/behavioral.json";
import codeReview from "@/services/api/seed/code-review.json";
import coding from "@/services/api/seed/coding.json";
import classes from "@/services/api/seed/low-level-design.json";
import resume from "@/services/api/seed/resume.json";
import design from "@/services/api/seed/system-design.json";
import tech from "@/services/api/seed/tech-talk.json";
import type { Question } from "@/shared/types";

// The questions the database starts with. The app uses them directly when it runs without the API.
export const starter = {
  coding, "low-level-design": classes, "system-design": design, "tech-talk": tech, behavioral, resume,
  "ai-build": aiBuild, "code-review": codeReview,
} as unknown as Record<string, Question[]>;
