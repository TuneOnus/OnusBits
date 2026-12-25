export type Doc = {
  id: string;
  name: string;
  html: string;
  at: string;
  /** Set on a version made for one job. */
  job?: { text: string; masterId: string };
};
/** One line of the resume said another way. `line` is its place in the resume it came from. */
export type Edit = { line: number; text: string; why: string };
export type Tailored = { edits: Edit[]; missing: string[]; refused: number };
