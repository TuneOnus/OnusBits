/** Text from a question, with the parts between backticks shown as code. */
export const Ticks = ({ children }: { children: string }) => children.split("`").map((x, i) => (i % 2 ? <code key={i}>{x}</code> : x));
