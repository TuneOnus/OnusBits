/** A run of equal lines, or a change: lines taken out and lines put in. */
export type Piece = { same: string[] } | { out: string[]; in: string[] };

/** Compares two files line by line (longest common part). */
export function diff(a: string, b: string): Piece[] {
  const [x, y] = [a.split("\n"), b.split("\n")];
  const len = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--) len[i][j] = x[i] === y[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const pieces: Piece[] = [];
  let [i, j] = [0, 0];
  while (i < x.length || j < y.length) {
    const last = pieces.at(-1);
    if (i < x.length && j < y.length && x[i] === y[j]) {
      if (last && "same" in last) last.same.push(x[i]);
      else pieces.push({ same: [x[i]] });
      i++;
      j++;
      continue;
    }
    const change = last && "out" in last ? last : { out: [], in: [] };
    if (change !== last) pieces.push(change);
    if (j >= y.length || (i < x.length && len[i + 1][j] >= len[i][j + 1])) change.out.push(x[i++]);
    else change.in.push(y[j++]);
  }
  return pieces;
}

/** The file after taking some changes and refusing the others. */
export const join = (pieces: Piece[], taken: (index: number) => boolean) =>
  pieces.flatMap((p, i) => ("same" in p ? p.same : taken(i) ? p.in : p.out)).join("\n");
