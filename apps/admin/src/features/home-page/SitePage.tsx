"use client";
import { useState } from "react";
import { KINDS } from "@/features/questions";
import { ApiError } from "@/shared/api";
import { byPath } from "@/shared/problems";
import { ConfirmDialog, day, LoadState, Notice, PageHeader, Problem } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { useUnsaved } from "@/shared/useUnsaved";
import { Moves, Words, Wrong } from "./HomePage";
import { read, readSite, type Saved, saveSite, type Site, siteProblems, WEB_KINDS, write } from "./service";

/** The words of the website's Practice and Interview pages. */
export function SitePage() {
  const saved = useLoad(readSite);
  const [notice, setNotice] = useState("");
  return saved.data ? (
    <div inert={saved.busy}>
      <Editor key={saved.data.version} saved={saved.data} notice={notice} onSaved={async (message) => { setNotice(""); await saved.reload(); setNotice(message); }} />
    </div>
  ) : (
    <><PageHeader title="Practice pages" /><LoadState of={saved} what="these pages" /></>
  );
}

const PAGES = [["interview", "Top of the Interview page"], ["practice", "Top of the Practice page"]];

function Editor({ saved, notice, onSaved }: { saved: Saved<Site>; notice: string; onSaved: (message: string) => Promise<void> }) {
  const [site, setSite] = useState(saved.body);
  const [checked, setChecked] = useState(false);
  const [fromApi, setFromApi] = useState<string[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = site !== saved.body;
  const leave = useUnsaved(dirty && !busy);
  const said = checked ? [...new Set([...siteProblems(site), ...fromApi])] : [];
  const problems = byPath(said);

  const change = (path: string, value: unknown) => { setFromApi([]); setSite((now) => write(now, path, value)); };
  const text = (path: string, title: string, rows = 1) => <Words key={path} title={title} rows={rows} value={read(site, path)} problems={problems[path]} change={(v) => change(path, v)} />;
  const unused = WEB_KINDS.filter((k) => !site.rounds.some((r) => r.kind === k));

  async function save() {
    setBusy(true);
    try {
      await saveSite(saved.version, site);
      await onSaved("Saved. People see it on the website within a minute.");
    } catch (e) {
      setError(e as Error);
      setFromApi(((e instanceof ApiError ? e.body : {}) as { problems?: string[] }).problems ?? []);
    }
    setBusy(false);
    setAsk(false);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setChecked(true);
    if (!busy && !siteProblems(site).length) setAsk(true);
  }

  return (
    <form className="stack" onSubmit={submit} noValidate aria-label="Practice pages">
      <PageHeader title="Practice pages" note={`The words on the Practice and Interview pages. Version ${saved.version}, ${day(saved.updatedAt)}`}>
        <button className="button main" disabled={busy || !dirty}>{busy ? "Saving…" : "Save"}</button>
      </PageHeader>
      {!dirty && !error && <Notice>{notice}</Notice>}
      <Problem error={error}>{error instanceof ApiError && error.status === 409 && <button type="button" className="button" onClick={() => location.reload()}>Open the latest version</button>}</Problem>
      {said.length > 0 && <div className="problem" role="alert"><p>Not saved. Correct the marked fields.</p></div>}

      {PAGES.map(([key, name]) => (
        <section key={key} className="card form">
          <h2>{name}</h2>
          {text(`${key}.label`, "Small line above")}{text(`${key}.title`, "Heading")}{text(`${key}.text`, "Text", 2)}{text(`${key}.heading`, "Heading above the cards")}
        </section>
      ))}

      <section className="card form">
        <h2>Cards, the same on both pages</h2>
        <p className="muted">Their order here is the order people see. A removed card only leaves the list: its questions stay.</p>
        <Wrong of={problems.rounds} />
        {site.rounds.map((r, i) => (
          <fieldset key={r.kind}>
            <legend>{KINDS[r.kind].name}</legend>
            {text(`rounds.${i}.title`, "Title")}{text(`rounds.${i}.about`, "About", 2)}
            <Moves name={KINDS[r.kind].name} list={site.rounds} at={i} change={(list) => change("rounds", list)} />
          </fieldset>
        ))}
        {unused.length > 0 && (
          <div className="row">
            {unused.map((k) => <button key={k} type="button" className="button small" onClick={() => change("rounds", [...site.rounds, { kind: k, title: KINDS[k].name, about: "" }])}>Add {KINDS[k].name}</button>)}
          </div>
        )}
      </section>

      <ConfirmDialog open={ask} busy={busy} title="Change these pages?" message="Everyone who opens the website sees the new words within a minute." confirmLabel="Save" onCancel={() => setAsk(false)} onConfirm={() => void save()} />
      {leave}
    </form>
  );
}
