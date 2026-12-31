import { Suspense } from "react";
import { QuestionNotice } from "@/app/QuestionNotice";
import { Waiting } from "@/app/Waiting";
import { available, getTopics } from "@/features/questions/server";
import type { Topic } from "@/shared/types";

/** Shows its children with the published coding questions, or says that they can't be read just now. */
type Props = { children: (questions: Topic[]) => React.ReactNode };
export const Coding = (props: Props) => <Suspense fallback={<Waiting what="exercises" />}><Loaded {...props} /></Suspense>;

async function Loaded({ children }: Props) {
  const topics = await available(getTopics());
  return topics ? children(topics.coding ?? []) : <QuestionNotice />;
}
