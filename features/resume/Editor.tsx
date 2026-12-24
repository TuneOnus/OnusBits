"use client";
import Highlight from "@tiptap/extension-highlight";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

export function Editor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, protocols: ["mailto", "tel"] } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }), Highlight, TextStyleKit, TableKit,
    ],
    content: html,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  const is = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive("bold"), italic: e?.isActive("italic"), underline: e?.isActive("underline"), highlight: e?.isActive("highlight"),
      bullets: e?.isActive("bulletList"), numbers: e?.isActive("orderedList"), link: e?.isActive("link"),
      block: [1, 2, 3].find((level) => e?.isActive("heading", { level })) ?? 0,
      size: (e?.getAttributes("textStyle").fontSize as string | undefined) ?? "", undo: e?.can().undo(), redo: e?.can().redo(),
    }),
  });
  if (!editor || !is) return null;
  const c = () => editor.chain().focus();
  const button = (label: string, run: () => void, on?: boolean, off = false) => (
    <button key={label} className="quiet" aria-pressed={on} disabled={off} onClick={run}>{label}</button>
  );
  const setLink = () => {
    const url = prompt("Link address (leave empty to remove it)", editor.getAttributes("link").href ?? "https://");
    if (url === null) return;
    if (url.trim() && url !== "https://") c().extendMarkRange("link").setLink({ href: url.trim() }).run();
    else c().extendMarkRange("link").unsetLink().run();
  };
  return (
    <>
      <div className="bar tools" role="toolbar" aria-label="Formatting">
        <select aria-label="Kind of line" value={is.block} onChange={(e) => {
          const level = Number(e.target.value) as 0 | 1 | 2 | 3;
          if (level) c().setHeading({ level }).run();
          else c().setParagraph().run();
        }}>
          <option value={0}>Text</option><option value={1}>Name</option><option value={2}>Section</option><option value={3}>Job or project</option>
        </select>
        <select aria-label="Text size" value={is.size} onChange={(e) => (e.target.value ? c().setFontSize(e.target.value).run() : c().unsetFontSize().run())}>
          <option value="">Normal size</option>{[9, 10, 11, 12, 14, 18, 24].map((n) => <option key={n} value={`${n}pt`}>{n} pt</option>)}
        </select>
        {button("Bold", () => c().toggleBold().run(), is.bold)}
        {button("Italic", () => c().toggleItalic().run(), is.italic)}
        {button("Underline", () => c().toggleUnderline().run(), is.underline)}
        {button("Highlight", () => c().toggleHighlight().run(), is.highlight)}
        {button("Points", () => c().toggleBulletList().run(), is.bullets)}
        {button("Numbers", () => c().toggleOrderedList().run(), is.numbers)}
        {button("Link", setLink, is.link)}
        <select aria-label="Align" value="" onChange={(e) => c().setTextAlign(e.target.value).run()}>
          <option value="" disabled>Align</option><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option>
        </select>
        <select aria-label="Columns" value="" onChange={(e) => (e.target.value === "0" ? c().deleteTable().run() : c().insertTable({ rows: 1, cols: Number(e.target.value), withHeaderRow: false }).run())}>
          <option value="" disabled>Columns</option><option value="2">2 columns here</option><option value="3">3 columns here</option><option value="0">Remove columns</option>
        </select>
        {button("Undo", () => c().undo().run(), undefined, !is.undo)}
        {button("Redo", () => c().redo().run(), undefined, !is.redo)}
      </div>
      <EditorContent editor={editor} className="paper" />
    </>
  );
}
