import { QuestionNotice } from "@/app/QuestionNotice";
import { available, getTopics } from "@/features/questions/server";
import type { Topic } from "@/shared/types";

/** Shows its children with the published coding questions, or says that they can't be read just now. */
export async function Coding({ children }: { children: (questions: Topic[]) => React.ReactNode }) {
  const topics = await available(getTopics());
  return topics ? children(topics.coding ?? []) : <QuestionNotice />;
}
