"use client";
import { useEffect, useState } from "react";
import { read, write } from "@/shared/storage";
import type { Learn } from "./types";
import { useLang } from "./useLang";

export function Before({ items }: { items: Learn["before"] }) {
  const [lang, toggle] = useLang();
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => setDone(read<string[]>("before", [])), []);
  const mark = (title: string, on: boolean) => {
    const next = on ? [...done, title] : done.filter((t) => t !== title);
    setDone(next);
    write("before", next);
  };
  return (
    <>
      {toggle}
      <ul className="list before">
        {items.map((x) => (
          <li key={x.title}>
            <label><input type="checkbox" checked={done.includes(x.title)} onChange={(e) => mark(x.title, e.target.checked)} /> <strong>{x.title}</strong></label>
            <p lang={lang}>{x.why[lang]}</p>
            <a href={x.url} target="_blank" rel="noreferrer">{x.link} ↗</a>
          </li>
        ))}
      </ul>
    </>
  );
}
