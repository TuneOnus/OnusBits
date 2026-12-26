/** What the API found wrong, by the field it is in: "tests.0.args". */
export type Problems = Record<string, string[]>;

/** The two most common problems, in plain words. */
const plain = (say: string) => say.replace(/^Too small: expected string to have >=1 characters$/, "Write something here").replace(/^Too small: expected (?:number to be|array to have) >=(\d+)(?: items)?$/, "At least $1")
  .replace(/^Too big: expected string to have <=(\d+) characters$/, "At most $1 characters");

export function byPath(problems: string[]): Problems {
  const found: Problems = {};
  for (const p of problems) {
    const [, path = "question", say = p] = /^([\w.-]+): ([\s\S]*)$/.exec(p) ?? [];
    (found[path] ??= []).push(plain(say));
  }
  return found;
}
