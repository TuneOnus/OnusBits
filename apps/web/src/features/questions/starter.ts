import aiBuild from "@seed/ai-build.json";
import behavioral from "@seed/behavioral.json";
import codeReview from "@seed/code-review.json";
import coding from "@seed/coding.json";
import classes from "@seed/low-level-design.json";
import resume from "@seed/resume.json";
import design from "@seed/system-design.json";
import tech from "@seed/tech-talk.json";
import type { Question } from "@/shared/types";

// The questions the database starts with. The app uses them directly when it runs without the API.
// Quick coding isn't here: only the mobile app has it.
export const starter = {
  coding, "low-level-design": classes, "system-design": design, "tech-talk": tech, behavioral, resume,
  "ai-build": aiBuild, "code-review": codeReview,
} as unknown as Record<string, Question[]>;
