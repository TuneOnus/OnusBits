"use client";
import { useId, useState } from "react";
import { KINDS, listQuestions } from "@/features/questions";
import { ApiError } from "@/shared/api";
import { byPath, type Problems } from "@/shared/problems";
import { ConfirmDialog, day, LoadState, Notice, PageHeader, Problem } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { useUnsaved } from "@/shared/useUnsaved";
import { type Home, problemsIn, read, readHome, type Saved, saveHome, WEB_KINDS, write } from "./service";

export function HomePage() {
  const saved = useLoad(readHome);
  const [notice, setNotice] = useState("");
  return saved.data ? (
    // Covered until the new version is here, so nothing typed in between is lost.
    <div inert={saved.busy}>
      <Editor key={saved.data.version} saved={saved.data} notice={notice} onSaved={async (message) => { setNotice(""); await saved.reload(); setNotice(message); }} />
    </div>
  ) : (
    <><PageHeader title="Home page" /><LoadState of={saved} what="the home page" /></>
  );
}

const TOOLS = [["career.resume", "Resume builder"], ["career.interview", "Mock interview"]];

function Editor({ saved, notice, onSaved }: { saved: Saved; notice: string; onSaved: (message: string) => Promise<void> }) {
  const [home, setHome] = useState(saved.body);
  const [checked, setChecked] = useState(false); // problems show from the first try to save
  const [fromApi, setFromApi] = useState<string[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [ask, setAsk] = useState<"save" | "reload" | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = home !== saved.body;
  const leave = useUnsaved(dirty && !busy);
  const said = checked ? [...new Set([...problemsIn(home), ...fromApi])] : [];
  const problems = byPath(said);
  const conflict = error instanceof ApiError && error.status === 409;

  const change = (path: string, value: unknown) => { setFromApi([]); setHome((now) => write(now, path, value)); };
  const text = (path: string, title: string, rows = 1) => <Words key={path} title={title} rows={rows} value={read(home, path)} problems={problems[path]} change={(v) => change(path, v)} />;

  async function save() {
    setBusy(true);
    try {
      await saveHome(saved.version, home);
      await onSaved("Saved. People see it on the website within a minute.");
    } catch (e) {
      setError(e as Error);
      setFromApi(((e instanceof ApiError ? e.body : {}) as { problems?: string[] }).problems ?? []);
    }
    setBusy(false);
    setAsk(null);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setChecked(true);
    if (!busy && !problemsIn(home).length) setAsk("save");
  }
  const { items: paths } = home.paths;
  const unused = WEB_KINDS.filter((k) => !paths.some((p) => p.kind === k));

  return (
    <form className="stack" onSubmit={submit} noValidate aria-label="Home page">
      <PageHeader title="Home page" note={`The words on the website's first page. Version ${saved.version}, ${day(saved.updatedAt)}`}>
        <button className="button main" disabled={busy || !dirty}>{busy ? "Saving…" : "Save"}</button>
      </PageHeader>
      {!dirty && !error && <Notice>{notice}</Notice>}
      <p className="muted">The words of the Practice and Interview pages are under Practice pages. The menu, the privacy and terms pages, and the answer about where progress is saved are part of the app.</p>
      <Problem error={error}>
        {conflict && (
          <>
            <p>Your changes are still here, and were not saved. Copy what you need, then open the latest version.</p>
            <button type="button" className="button" onClick={() => setAsk("reload")}>Open the latest version</button>
          </>
        )}
      </Problem>
      {said.length > 0 && <div className="problem" role="alert"><p>Not saved. {said.length === 1 ? "One field needs" : `${said.length} fields need`} a correction. {said.length === 1 ? "It is" : "They are"} marked below.</p></div>}

      <section className="card form">
        <h2>Top of the page</h2>
        {text("hero.label", "Small line above")}{text("hero.title", "Heading, first line")}{text("hero.accent", "Heading, second line in colour")}
        {text("hero.text", "Text", 2)}{text("hero.paths", "First button: goes to the learning paths")}{text("hero.interview", "Second button: opens the interviews")}
      </section>

      <section className="card form">
        <h2>Learning paths</h2>
        {text("paths.title", "Heading of the paths")}
        <Wrong of={problems["paths.items"]} />
        {paths.map((p, i) => (
          <fieldset key={p.kind}>
            <legend>{KINDS[p.kind].name}</legend>
            {text(`paths.items.${i}.title`, "Title")}{text(`paths.items.${i}.about`, "About", 2)}
            <Moves name={KINDS[p.kind].name} list={paths} at={i} change={(list) => change("paths.items", list)} />
          </fieldset>
        ))}
        {unused.length > 0 && (
          <div className="row">
            {unused.map((k) => <button key={k} type="button" className="button small" onClick={() => change("paths.items", [...paths, { kind: k, title: KINDS[k].name, about: "" }])}>Add {KINDS[k].name}</button>)}
          </div>
        )}
      </section>

      <section className="card form">
        <h2>Featured challenge</h2>
        <Challenge home={home} problems={problems} change={(value) => change("challenge", value)} />
        {text("challenge.label", "Small line above the challenge")}{text("challenge.title", "Challenge title")}{text("challenge.text", "Challenge text", 3)}{text("challenge.button", "Challenge button")}
      </section>

      <section className="card form">
        <h2>Career tools</h2>
        {text("career.title", "Heading of the tools")}
        {TOOLS.map(([path, name]) => (
          <fieldset key={path}>
            <legend>{name}</legend>
            {text(`${path}.title`, "Title")}{text(`${path}.text`, "Text", 2)}{text(`${path}.button`, "Button")}
          </fieldset>
        ))}
      </section>

      <section className="card form">
        <h2>Questions people ask</h2>
        <p className="muted">For a link to a page of the app write [words](/practice/coding).</p>
        {text("faq.title", "Heading of the questions")}
        <Wrong of={problems["faq.items"]} />
        {home.faq.items.map((_, i) => (
          // The length is in the key, so a removed item takes its place along.
          <fieldset key={`${home.faq.items.length}.${i}`}>
            <legend>Question {i + 1}</legend>
            {text(`faq.items.${i}.ask`, "Question")}{text(`faq.items.${i}.answer`, "Answer", 3)}
            <Moves name={`question ${i + 1}`} list={home.faq.items} at={i} change={(list) => change("faq.items", list)} />
          </fieldset>
        ))}
        <div><button type="button" className="button small" onClick={() => change("faq.items", [...home.faq.items, { ask: "", answer: "" }])}>Add a question</button></div>
      </section>

      <section className="card form">
        <h2>In search results</h2>
        {text("search.title", "Page title")}{text("search.description", "Description", 2)}
      </section>

      <ConfirmDialog
        open={ask !== null} busy={busy} danger={ask === "reload"}
        title={ask === "reload" ? "Open the latest version?" : "Change the home page?"}
        message={ask === "reload" ? "The changes you did not save are lost." : "Everyone who opens the website sees the new words within a minute."}
        confirmLabel={ask === "reload" ? "Open it" : "Save"}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          if (ask === "save") return void save();
          setAsk(null);
          void onSaved("This is the latest version.");
        }}
      />
      {leave}
    </form>
  );
}

export const Wrong = ({ of, id }: { of?: string[]; id?: string }) => (of ? <small id={id} className="wrong">{of.join(". ")}</small> : null);

export function Words({ title, value, rows, problems, change }: { title: string; value: string; rows: number; problems?: string[]; change: (value: string) => void }) {
  const id = useId();
  const shared = { value, "aria-invalid": problems && true, "aria-describedby": problems && id };
  return (
    <div>
      <label className="field">
        <span>{title}</span>
        {rows > 1 ? <textarea {...shared} rows={rows} onChange={(e) => change(e.target.value)} /> : <input {...shared} onChange={(e) => change(e.target.value)} />}
      </label>
      <Wrong id={id} of={problems} />
    </div>
  );
}

export function Moves<T>({ name, list, at, change }: { name: string; list: T[]; at: number; change: (list: T[]) => void }) {
  const swap = (to: number) => change(list.map((v, i) => (i === at ? list[to] : i === to ? list[at] : v)));
  return (
    <div className="row">
      <button type="button" className="button small" aria-label={`Move ${name} up`} disabled={!at} onClick={() => swap(at - 1)}>Up</button>
      <button type="button" className="button small" aria-label={`Move ${name} down`} disabled={at === list.length - 1} onClick={() => swap(at + 1)}>Down</button>
      <button type="button" className="button small" aria-label={`Remove ${name}`} disabled={list.length === 1} onClick={() => change(list.filter((_, i) => i !== at))}>Remove</button>
    </div>
  );
}

/** Only a published question can be the challenge: people open it from here. */
function Challenge({ home, problems, change }: { home: Home; problems: Problems; change: (value: Home["challenge"]) => void }) {
  const questions = useLoad(listQuestions);
  const { challenge } = home;
  const now = `${challenge.kind}/${challenge.id}`;
  const open = (questions.data ?? []).filter((q) => q.status === "published" && WEB_KINDS.includes(q.kind));
  return (
    <div>
      <LoadState of={questions} what="the questions" />
      {questions.data && (
        <label className="field">
          <span>Question it opens</span>
          <select value={now} onChange={(e) => { const [kind, id] = e.target.value.split("/"); change({ ...challenge, kind: kind as Home["challenge"]["kind"], id }); }}>
            {!open.some((q) => `${q.kind}/${q.id}` === now) && <option value={now}>{now} (not published: the section is hidden)</option>}
            {open.map((q) => <option key={`${q.kind}/${q.id}`} value={`${q.kind}/${q.id}`}>{KINDS[q.kind].name}: {q.title}</option>)}
          </select>
        </label>
      )}
      <Wrong of={problems["challenge.id"]} />
    </div>
  );
}
