import type { RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import { minus } from "./rules";
import { topics } from "./topics";
import type { ClassWork } from "./types";

export const classesInfo: RoundInfo<ClassWork> = {
  kind: "low-level-design",
  name: "Low-level design",
  about: "Design the classes, write them in your language, then watch the requirements change.",
  topics,
  parts: [
    { key: "meets", label: "Does the job", weight: 30, by: "ai" },
    { key: "duties", label: "Clear duties", weight: 30, by: "ai" },
    { key: "change", label: "Takes the change", weight: 20, by: "ai" },
    { key: "communication", label: "Communication", weight: 20, by: "ai", needsTalk: true },
  ],
  appScores: () => ({}),
  minus,
  solved: (_id, w) => w.first !== "" && w.code !== w.first,
  keep: true,
  Details,
};
