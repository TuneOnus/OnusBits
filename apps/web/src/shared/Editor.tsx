"use client";
import { cpp } from "@codemirror/lang-cpp";
import { go } from "@codemirror/lang-go";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { Compartment, EditorState, Prec } from "@codemirror/state";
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
  "&": { height: "100%", fontSize: "var(--code-size, 14px)", backgroundColor: "var(--surface)" },
  ".cm-scroller": { fontFamily: "var(--mono)", lineHeight: "1.6" },
  ".cm-gutters": { backgroundColor: "var(--surface)", color: "var(--muted)", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--ground)" },
  "&.cm-focused": { outline: "2px solid var(--accent)" },
  ".cm-content": { caretColor: "var(--ink)", color: "var(--ink)" },
  ".cm-cursor": { borderLeftColor: "var(--ink)" },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": { background: "var(--pick)" },
  ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": { backgroundColor: "var(--good-bg)", color: "inherit" },
  ".cm-tooltip, .cm-panels": { backgroundColor: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)" },
});
// The colours follow light and dark by themselves, so an open editor needs nothing when the look changes.
const colours = syntaxHighlighting(HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier, t.bool, t.null], color: "var(--code-word)" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "var(--code-text)" },
  { tag: t.number, color: "var(--code-number)" },
  { tag: [t.comment, t.meta], color: "var(--code-note)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.definition(t.variableName), t.className, t.typeName], color: "var(--code-name)" },
]));

export function Editor({ start, lang, locked, onChange, onRun }: {
  start: string; lang: EditorLang; locked: boolean; onChange: (code: string) => void;
  /** Ctrl or Cmd with Enter, where the page can run the code. */
  onRun?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lock = useRef(new Compartment());
  const change = useRef(onChange);
  change.current = onChange;
  const run = useRef(onRun);
  run.current = onRun;

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: start,
        extensions: [
          // Before basicSetup's own use of these keys, which adds an empty line.
          Prec.highest(keymap.of([{ key: "Mod-Enter", run: () => (run.current ? (run.current(), true) : false) }])),
          basicSetup,
          keymap.of([indentWithTab]),
          indentUnit.of(lang === "javascript" || lang === "typescript" ? "  " : "    "),
          languages[lang].mode(),
          theme,
          colours,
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
