/** Where a lesson stands: hidden, waiting to be published, changed here, or as the course file has it. */
export function Badges({ added, draft, edited, hidden }: { added: boolean; draft: boolean; edited: boolean; hidden: boolean }) {
  const all: [boolean, string, string][] = [
    [hidden, "hidden", "Hidden"],
    [draft, "draft", added && !edited ? "New, not published" : "Draft not published"],
    [edited, "published", added ? "Added here" : "Changed here"],
  ];
  const shown = all.filter(([on]) => on);
  if (!shown.length) return <span className="muted">From the file</span>;
  return <span className="row">{shown.map(([, status, words]) => <span key={words} className="badge" data-status={status}>{words}</span>)}</span>;
}
