"use client";
import { cpp } from "@codemirror/lang-cpp";
import { go } from "@codemirror/lang-go";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { indentUnit } from "@codemirror/language";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { basicSetup } from "codemirror";
import { useEffect, useRef } from "react";

const languages = {
  python: { name: "Python", mode: python },
  javascript: { name: "JavaScript", mode: javascript },
  typescript: { name: "TypeScript", mode: () => javascript({ typescript: true }) },
  java: { name: "Java", mode: java },
  cpp: { name: "C++", mode: cpp },
  go: { name: "Go", mode: go },
};
export type EditorLang = keyof typeof languages;
export const languageNames = Object.entries(languages).map(([id, l]) => [id, l.name] as [EditorLang, string]);

const theme = EditorView.theme({
  "&": { height: "100%", fontSize: "14px", backgroundColor: "var(--surface)" },
  ".cm-scroller": { fontFamily: "var(--mono)", lineHeight: "1.6" },
  ".cm-gutters": { backgroundColor: "var(--surface)", color: "var(--muted)", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--ground)" },
  "&.cm-focused": { outline: "2px solid var(--accent)", outlineOffset: "-2px" },
});

export function Editor({ start, lang, locked, onChange }: {
  start: string; lang: EditorLang; locked: boolean; onChange: (code: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lock = useRef(new Compartment());
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: start,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          indentUnit.of(lang === "javascript" || lang === "typescript" ? "  " : "    "),
          languages[lang].mode(),
          theme,
          EditorView.contentAttributes.of({ "aria-label": "Code editor" }),
          lock.current.of(EditorState.readOnly.of(true)),
          EditorView.updateListener.of((u) => u.docChanged && change.current(u.state.doc.toString())),
        ],
      }),
    });
    view.current = v;
    return () => v.destroy();
  }, [start, lang]);

  useEffect(() => {
    view.current?.dispatch({ effects: lock.current.reconfigure(EditorState.readOnly.of(locked)) });
    if (!locked) view.current?.focus();
  }, [locked, start, lang]);

  return <div ref={host} className="editor" />;
}
