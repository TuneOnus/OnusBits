import type { RoundInfo } from "@/shared/types";
import { Details } from "./Details";
import { minus } from "./rules";
import type { ClassTopic, ClassWork } from "./types";

export const classesInfo: RoundInfo<ClassWork, ClassTopic> = {
  kind: "low-level-design",
  name: "Low-level design",
  about: "Design the classes, write them in your language, then watch the requirements change.",
  parts: [
    { key: "meets", label: "Does the job", weight: 30, by: "ai" },
    { key: "duties", label: "Clear duties", weight: 30, by: "ai" },
    { key: "change", label: "Takes the change", weight: 20, by: "ai" },
    { key: "communication", label: "Communication", weight: 20, by: "ai", needsTalk: true },
  ],
  appScores: () => ({}),
  minus,
  solved: (_t, w) => w.first !== "" && w.code !== w.first,
  keep: true,
  Details,
};
