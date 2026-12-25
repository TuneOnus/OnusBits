import type { Question } from "@/features/talk";
import { readOwn, writeOwn } from "@/shared/storage";

type Plan = { questions: Question[]; context: string };
export const getInterview = () => readOwn<Plan | null>("resume-interview", null);
export const setInterview = (p: Plan) => writeOwn("resume-interview", p);
