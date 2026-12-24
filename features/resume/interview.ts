import type { Question } from "@/features/talk";
import { read, write } from "@/shared/storage";

type Plan = { questions: Question[]; context: string };
export const getInterview = () => read<Plan | null>("resume-interview", null);
export const setInterview = (p: Plan) => write("resume-interview", p);
