import { cache } from "react";
import first from "@seed/pages/learn.json";
import { pageWords } from "@/shared/server/words";
import type { Learn } from "./types";

export type { Learn };
export const getLearn = cache(() => pageWords<Learn>("learn", first as Learn));
