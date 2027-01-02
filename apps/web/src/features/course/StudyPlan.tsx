"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { onOwnChange, readOwn, writeOwn } from "@/shared/storage";
import { dayKey, type PlanLesson, type Settings, studies, studyPlan } from "./studyPlan";
import { useDone } from "./useDone";

type Track = { id: string; title: string; lessons: PlanLesson[] };
type Saved = Settings & { today?: { day: string; ids: string[] } };
const date = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function StudyPlan({ base, tracks }: { base: string; tracks: Track[] }) {
  const { done } = useDone();
  const [saved, setSaved] = useState<Saved | null>(null);
  const [form, setForm] = useState<Settings>({ course: tracks[0]?.id ?? "", perDay: 3, week: 6 });
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState<Date | null>(null); // read in the browser, in the person's own time

  useEffect(() => {
    const load = () => {
      const s = readOwn<Saved | null>("study-plan", null);
      setSaved(s);
      if (s) setForm({ course: s.course, perDay: s.perDay, week: s.week });
    };
    load();
    setNow(new Date());
    return onOwnChange(load);
  }, []);

  const track = tracks.find((t) => t.id === saved?.course);
  const fixed = saved?.today && now && saved.today.day === dayKey(now) ? saved.today.ids : null;
  const plan = saved && track && now ? studyPlan(track.lessons, done, saved, now, fixed) : null;

  // Today's lessons are written down once, and stay the same all day.
  const first = plan && !fixed && plan.today.length ? plan.today.map((l) => l.id).join() : "";
  useEffect(() => {
    if (first && saved && now) writeOwn("study-plan", { ...saved, today: { day: dayKey(now), ids: first.split(",") } });
  }, [first]);

  if (!now) return null;

  const lesson = (l: PlanLesson) => (
    <li key={l.id}>
      <Link href={`${base}/${l.id}`}>
        <span><span className="tick" data-done={done.includes(l.id)} aria-label={done.includes(l.id) ? "Done" : "Not done yet"}>{done.includes(l.id) ? "✓" : ""}</span>{l.title}</span>
      </Link>
    </li>
  );

  if (!plan || editing) {
    return (
      <form className="bar" onSubmit={(e) => { e.preventDefault(); writeOwn("study-plan", form); setEditing(false); }}>
        <label>Course{" "}
          <select value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}>
            {tracks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
        <label>Each day{" "}
          <select value={form.perDay} onChange={(e) => setForm({ ...form, perDay: Number(e.target.value) })}>
            {[[1, "1 lesson, about 20 minutes"], [3, "3 lessons, about 1 hour"], [6, "6 lessons, about 2 hours"], [9, "9 lessons, about 3 hours"]].map(([n, words]) => <option key={n} value={n}>{words}</option>)}
          </select>
        </label>
        <label>Days a week{" "}
          <select value={form.week} onChange={(e) => setForm({ ...form, week: Number(e.target.value) as Settings["week"] })}>
            <option value={5}>5, weekends off</option>
            <option value={6}>6, Sundays off</option>
            <option value={7}>Every day</option>
          </select>
        </label>
        <button className="main">{saved ? "Save plan" : "Build my plan"}</button>
      </form>
    );
  }

  return (
    <>
      <p>
        <strong>{track!.title}:</strong> {plan.left} {plan.left === 1 ? "lesson" : "lessons"} left.
        {plan.left > 0 && <> At this pace you finish on <strong>{date(plan.finish)}</strong>.</>}{" "}
        <button type="button" className="link" onClick={() => setEditing(true)}>Change plan</button>
      </p>
      <section>
        <h2>Today</h2>
        {plan.today.length ? <ul className="list">{plan.today.map(lesson)}</ul>
          : <p className="muted">{studies(now, saved!.week) ? "You have finished this course." : "A rest day. Revise something, or start the next day early."}</p>}
      </section>
      {plan.coming.length > 0 && (
        <section>
          <h2>Coming days</h2>
          {plan.coming.slice(0, 7).map((d) => (
            <details key={dayKey(d.date)}>
              <summary>{date(d.date)} <small className="muted">({d.lessons.length})</small></summary>
              <ul className="list">{d.lessons.map(lesson)}</ul>
            </details>
          ))}
        </section>
      )}
    </>
  );
}
