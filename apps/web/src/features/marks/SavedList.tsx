"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { onOwnChange } from "@/shared/storage";
import { getMarks, type Mark, setMark } from "./marks";

export function SavedList() {
  const [marks, show] = useState<Mark[] | null>(null);
  useEffect(() => {
    const read = () => show(getMarks());
    read();
    return onOwnChange(read);
  }, []);
  if (!marks) return null;
  if (!marks.length) return <p>Nothing saved yet. Press ☆ Save, or add a note, on any question or pattern page.</p>;
  return (
    <ul className="list saved">
      {marks.map((m) => (
        <li key={m.href}>
          <Link href={m.href}>
            <span><strong>{m.saved && "★ "}{m.title}</strong>{m.note && <><br /><span className="muted note">{m.note}</span></>}</span>
          </Link>
          <button type="button" className="link" onClick={() => { if (!m.note || confirm("Remove this, and your note on it?")) setMark({ ...m, saved: false, note: "" }); }}>Remove</button>
        </li>
      ))}
    </ul>
  );
}
