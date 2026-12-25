import type { Review } from "@/features/interviewer";
import type { Finished } from "@/shared/types";

export type Report = Finished<any> & {
  id: string;
  at: string;
  review: Review | null;
  reviewState: "pending" | "done" | "none"; // none = demo, there is no AI to review it
};
