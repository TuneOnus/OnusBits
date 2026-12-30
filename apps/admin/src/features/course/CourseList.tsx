"use client";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog, LoadState, Notice, PageHeader, Problem, Table } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { Badges } from "./badges";
import { Layout } from "./Layout";
import { type Item, readCourse, saveOrder, setHidden, type Stage } from "./service";

type Ask = { hide: Item } | { order: Stage; ids: string[] };

/** Every lesson of the course by stage. Lessons are opened, hidden and put in order here. */
export function CourseList() {
  const course = useLoad(readCourse);
  const [moved, setMoved] = useState<Record<number, string[]>>({});
  const [ask, setAsk] = useState<Ask | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<Error | null>(null);

  /** The stage's lessons as they are on the screen, which may not be saved yet. */
  const shown = (s: Stage) => (moved[s.n] ? moved[s.n]!.flatMap((id) => s.lessons.filter((l) => l.id === id)) : s.lessons);
  function move(s: Stage, from: number, by: number) {
    const ids = shown(s).map((l) => l.id);
    [ids[from], ids[from + by]] = [ids[from + by]!, ids[from]!];
    setNotice("");
    setMoved({ ...moved, [s.n]: ids });
  }
  const forget = (stage: number) => setMoved(({ [stage]: _, ...rest }) => rest);

  async function change(run: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await run();
      await course.reload();
      setNotice(done);
    } catch (e) {
      setError(e as Error);
    }
    setBusy(false);
    setAsk(null);
  }
  const hide = (l: Item) => change(() => setHidden(l.id, l.version, !l.hidden), `“${l.title}” is ${l.hidden ? "shown again" : "hidden"}.`);
  function confirm() {
    if (!ask) return;
    if ("hide" in ask) return void hide(ask.hide);
    void change(async () => { await saveOrder(ask.order.n, ask.ids); forget(ask.order.n); }, "The new order is saved.");
  }

  const rows = (lessons: Item[], stage?: Stage) => lessons.map((l, i) => ({
    id: l.id,
    cells: [
      { name: "Lesson", value: <><Link href={`/course/${l.id}`}><strong>{l.title}</strong></Link><small className="muted">{l.id}</small></> },
      { name: "State", value: <Badges {...l} /> },
      {
        name: "Action",
        value: (
          <span className="row">
            {stage && <button type="button" className="button small" aria-label={`Move up: ${l.title}`} disabled={busy || i === 0} onClick={() => move(stage, i, -1)}>Up</button>}
            {stage && <button type="button" className="button small" aria-label={`Move down: ${l.title}`} disabled={busy || i === lessons.length - 1} onClick={() => move(stage, i, 1)}>Down</button>}
            <button type="button" className="button small" aria-label={`${l.hidden ? "Show" : "Hide"}: ${l.title}`} disabled={busy || course.busy} onClick={() => (l.hidden ? void hide(l) : setAsk({ hide: l }))}>{l.hidden ? "Show" : "Hide"}</button>
          </span>
        ),
      },
    ],
  }));

  return (
    <>
      <PageHeader title="Course" note="What people read under Courses. Your changes stay when the course file is loaded again." />
      <Notice>{notice}</Notice>
      <Problem error={error}><button type="button" className="button" onClick={() => { setError(null); setMoved({}); void course.reload(); }}>Show the latest list</button></Problem>
      <LoadState of={course} what="the course" />
      {course.data && <Layout key={course.data.layoutVersion} course={course.data} onSaved={async () => { await course.reload(); setNotice("Courses and stages are saved."); }} />}
      {course.data?.stages.map((s) => (
        <details key={s.n} className="card stack">
          <summary>Stage {String(s.n).padStart(2, "0")}: {s.name} <span className="muted">({s.lessons.length}){s.hold && " · On hold"}</span></summary>
          <div className="row">
            <Link className="button" href={`/course/new?stage=${s.n}`}>New lesson in stage {s.n}</Link>
            {moved[s.n] && (
              <>
                <button type="button" className="button main" disabled={busy} onClick={() => setAsk({ order: s, ids: moved[s.n]! })}>Save order</button>
                <button type="button" className="button" disabled={busy} onClick={() => forget(s.n)}>Undo order</button>
              </>
            )}
          </div>
          <Table label={`Lessons of stage ${s.n}`} empty="No lessons yet." rows={rows(shown(s), s)} />
          {s.notes.length > 0 && <><h3>Notes and revision</h3><Table label={`Notes of stage ${s.n}`} empty="No notes." rows={rows(s.notes)} /></>}
        </details>
      ))}
      {course.data && course.data.general.length > 0 && (
        <details className="card stack">
          <summary>About the course</summary>
          <Table label="About the course" empty="No pages." rows={rows(course.data.general)} />
        </details>
      )}
      <ConfirmDialog
        open={ask !== null} busy={busy} danger={ask !== null && "hide" in ask}
        title={!ask ? "" : "hide" in ask ? `Hide: ${ask.hide.title}?` : `Save the order of stage ${ask.order.n}?`}
        message={ask && ("hide" in ask ? "It disappears from the website within a minute. Nothing is deleted, and you can show it again." : "People see the new order within a minute.")}
        confirmLabel={ask && "hide" in ask ? "Hide" : "Save"} onCancel={() => setAsk(null)} onConfirm={confirm}
      />
    </>
  );
}
