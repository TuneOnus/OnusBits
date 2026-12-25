import type { ClassWork } from "./types";

export const POINTS_PER_HINT = 5;
export const minus = ({ hintsUsed }: ClassWork) => ({ points: hintsUsed * POINTS_PER_HINT, why: `${hintsUsed} ${hintsUsed === 1 ? "hint" : "hints"}` });
