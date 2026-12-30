"use client";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { ConfirmDialog, Field, Problem } from "@/shared/ui";
import { useUnsaved } from "@/shared/useUnsaved";
import { checkLayout, type Course, saveLayout, type Track } from "./service";

type Form = { title: string; courses: Track[]; stages: { n: number; name: string; added: boolean }[] };
const toForm = (c: Course): Form => ({ title: c.title, courses: c.courses, stages: c.stages.map(({ n, name, added }) => ({ n, name, added })) });
/** An address part from the title, or a number when the title has no English letters or is taken. */
function idFor(title: string, taken: string[]) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50);
  return slug && !taken.includes(slug) ? slug : `course-${Date.now().toString(36)}`;
}
const two = (n: number) => String(n).padStart(2, "0");

/** The courses people choose from and the stages they are made of. New ones are added here. */
export function Layout({ course, onSaved }: { course: Course; onSaved: () => Promise<void> }) {
  const [first] = useState(() => toForm(course));
  const [form, setForm] = useState(first);
  const [name, setName] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(first);
  const leave = useUnsaved(dirty && !busy);

  const set = (next: Partial<Form>) => { setForm({ ...form, ...next }); setProblems([]); };
  const setCourse = (id: string, next: Partial<Track>) => set({ courses: form.courses.map((c) => (c.id === id ? { ...c, ...next } : c)) });
  function move(from: number, by: number) {
    const courses = [...form.courses];
    [courses[from], courses[from + by]] = [courses[from + by]!, courses[from]!];
    set({ courses });
  }
  function addCourse() {
    const title = name.trim();
    if (!title) return;
    set({ courses: [...form.courses, { id: idFor(title, form.courses.map((c) => c.id)), title, stages: [], hidden: false, added: true }] });
    setName("");
  }
  const addStage = () => set({ stages: [...form.stages, { n: Math.max(0, ...form.stages.map((s) => s.n)) + 1, name: "New stage", added: true }] });

  const layout = () => ({
    title: form.title,
    courses: form.courses.map(({ id, title, stages, hidden }) => ({ id, title, stages, hidden })),
    stages: form.stages.map(({ n, name }) => ({ n, name })),
  });
  function review() {
    const found = checkLayout(layout()).problems ?? [];
    setProblems(found);
    if (!found.length) setAsk(true);
  }
  async function save() {
    setBusy(true);
    setError(null);
    try {
      await saveLayout(course.layoutVersion, layout());
      await onSaved();
    } catch (e) {
      setError(e as Error);
      setProblems(((e instanceof ApiError ? e.body : {}) as { problems?: string[] }).problems ?? []);
    }
    setBusy(false);
    setAsk(false);
  }

  return (
    <details className="card stack">
      <summary>Courses and stages <span className="muted">({form.courses.length} courses, {form.stages.length} stages)</span></summary>
      <Problem error={error} />
      {problems.length > 0 && <div className="problem" role="alert"><p>Not saved. Correct these first.</p><ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
      <div className="form">
        <Field label="Name of everything together"><input value={form.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} /></Field>
        {form.courses.map((c, i) => (
          <fieldset key={c.id}>
            <legend>Course {i + 1}{c.hidden && " (hidden)"}</legend>
            <Field label="Course name"><input value={c.title} maxLength={80} onChange={(e) => setCourse(c.id, { title: e.target.value })} /></Field>
            <details>
              <summary>Stages: {c.stages.length ? c.stages.map(two).join(", ") : "none yet"}</summary>
              {form.stages.map((s) => (
                <label key={s.n} className="check">
                  <input type="checkbox" checked={c.stages.includes(s.n)}
                    onChange={(e) => setCourse(c.id, { stages: e.target.checked ? [...c.stages, s.n].sort((a, b) => a - b) : c.stages.filter((n) => n !== s.n) })} />
                  {two(s.n)} {s.name}
                </label>
              ))}
            </details>
            <div className="row">
              <button type="button" className="button small" aria-label={`Move up: ${c.title}`} disabled={i === 0} onClick={() => move(i, -1)}>Up</button>
              <button type="button" className="button small" aria-label={`Move down: ${c.title}`} disabled={i === form.courses.length - 1} onClick={() => move(i, 1)}>Down</button>
              <button type="button" className="button small" aria-label={`${c.hidden ? "Show" : "Hide"} course: ${c.title}`} onClick={() => setCourse(c.id, { hidden: !c.hidden })}>{c.hidden ? "Show" : "Hide"}</button>
            </div>
          </fieldset>
        ))}
        <div className="row">
          <Field label="New course name"><input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></Field>
          <button type="button" className="button small" disabled={!name.trim()} onClick={addCourse}>Add course</button>
        </div>
        <details>
          <summary>Stage names</summary>
          {form.stages.map((s) => (
            <Field key={s.n} label={`Stage ${two(s.n)}${s.added ? " (added here)" : ""}`}>
              <input value={s.name} maxLength={80} onChange={(e) => set({ stages: form.stages.map((x) => (x.n === s.n ? { ...x, name: e.target.value } : x)) })} />
            </Field>
          ))}
        </details>
        <div className="row">
          <button type="button" className="button small" onClick={addStage}>Add stage</button>
          <button type="button" className="button main" disabled={!dirty || busy} onClick={review}>Save courses</button>
          {dirty && <button type="button" className="button" disabled={busy} onClick={() => { setForm(first); setProblems([]); }}>Undo changes</button>}
        </div>
      </div>
      <ConfirmDialog
        open={ask} busy={busy} title="Save courses and stages?" confirmLabel="Save"
        message="People see it within a minute. A new course or stage appears once it has a published lesson."
        onCancel={() => setAsk(false)} onConfirm={() => void save()}
      />
      {leave}
    </details>
  );
}
