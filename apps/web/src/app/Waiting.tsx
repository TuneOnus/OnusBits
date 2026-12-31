/**
 * What shows while something is on its way: its rough shape, and after some seconds why it takes long.
 * The second line comes by CSS, because a page that is still loading runs no code of its own here.
 */
export function Waiting({ what, shape = "list" }: { what: string; shape?: "list" | "cards" | "exercise" }) {
  return (
    <div className="waiting" role="status">
      <p>Loading {what}…</p>
      <p className="late">Still loading. The server may be starting, which can take about a minute. There is no need to reload.</p>
      <div className="bones" data-shape={shape} aria-hidden="true">{Array.from({ length: shape === "exercise" ? 2 : 4 }, (_, i) => <i key={i} />)}</div>
    </div>
  );
}
