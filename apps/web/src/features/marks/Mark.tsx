"use client";
import { useEffect, useState } from "react";
import { onOwnChange } from "@/shared/storage";
import { type Mark as Saved, markFor, setMark } from "./marks";

export function Mark({ href, title }: { href: string; title: string }) {
  const [mark, show] = useState<Saved | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const read = () => show(markFor(href) ?? { href, title, saved: false, note: "", at: "" });
    read();
    return onOwnChange(read);
  }, [href, title]);
  if (!mark) return null;
  const change = (part: Partial<Saved>) => {
    const next = { ...mark, ...part, title, at: new Date().toISOString() };
    show(next);
    setFailed(!setMark(next));
  };
  return (
    <div className="mark">
      <button type="button" className="quiet" aria-pressed={mark.saved} onClick={() => change({ saved: !mark.saved })}>{mark.saved ? "★ Saved" : "☆ Save"}</button>
      <details>
        <summary>{mark.note ? "My note ●" : "Add a note"}</summary>
        <textarea rows={4} maxLength={4000} aria-label="My note" value={mark.note} placeholder="What should you remember next time?" onChange={(e) => change({ note: e.target.value })} />
        <small className="muted">Kept in this browser only.</small>
      </details>
      {failed && <small className="bad" role="alert">This browser has no room left, so it wasn’t saved.</small>}
    </div>
  );
}
