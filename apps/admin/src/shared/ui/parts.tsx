import type { Loaded } from "../useLoad";

export function PageHeader({ title, note, children }: { title: React.ReactNode; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {note && <p className="muted">{note}</p>}
      </div>
      {children && <div className="row">{children}</div>}
    </header>
  );
}

/** Numbers in a row. A value that is not known yet is a dash, never a zero. */
export function Stats({ label, items }: { label: string; items: { name: string; value: React.ReactNode; hint?: string }[] }) {
  return (
    <dl className="card stats" aria-label={label}>
      {items.map((i) => (
        <div key={i.name}>
          <dt>{i.name}</dt>
          <dd>{i.value ?? "–"}</dd>
          {i.hint && <dd className="hint">{i.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** Loading, or what went wrong with a way to try again. Nothing once the data is there. */
export function LoadState({ of, what }: { of: Loaded<unknown>; what: string }) {
  if (of.error)
    return (
      <div className="problem" role="alert">
        <p>{of.error.message}</p>
        <button type="button" className="button" onClick={() => void of.reload()} disabled={of.busy}>Try again</button>
      </div>
    );
  return of.data === undefined ? <p role="status" className="loading">Loading {what}…</p> : null;
}

export const Notice = ({ children }: { children?: React.ReactNode }) => (children ? <p role="status" className="notice">{children}</p> : null);

export function Problem({ error, children }: { error?: Error | null; children?: React.ReactNode }) {
  return error ? <div className="problem" role="alert"><p>{error.message}</p>{children}</div> : null;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}

export type Cell = { name: string; value: React.ReactNode };
/** A table that becomes a list of cards on a phone. */
export function Table({ label, rows, empty }: { label: string; rows: { id: string; cells: Cell[] }[]; empty: string }) {
  if (!rows.length) return <p className="card muted">{empty}</p>;
  return (
    <div className="card table">
      <table aria-label={label}>
        <thead><tr>{rows[0].cells.map((c) => <th key={c.name} scope="col">{c.name}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}>{r.cells.map((c) => <td key={c.name} data-name={c.name}>{c.value}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });
