"use client";
import { createContext, Fragment, useContext, useState } from "react";
import type { Program } from "@/features/runner";

/** Set where the page can run code. A Python block marked `run` then gets its button. */
export const TryCode = createContext<((program: Program) => void) | null>(null);

// The part of Markdown that the handbook uses: paragraphs, lists, tables, code blocks, bold, italics, code and links.
export function inline(text: string): React.ReactNode[] {
  return text.split(/(````.+?````|`[^`]+`|\*\*(?:`[^`]*`|[\s\S])+?\*\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\)|(?<![\w\\*])\*(?!\s)[^*\n]+?(?<!\s)\*(?!\w)|^_(?!_)[^\n]+(?<!_)_$)/).map((part, i) => {
    if (i % 2 === 0) return part.replace(/\\([\\_*[\]|.+#!()<>~`{}-])/g, "$1");
    if (part.startsWith("`")) return <code key={i}>{part.replace(/^`+|`+$/g, "")}</code>;
    if (part.startsWith("**")) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    if (part.startsWith("*") || part.startsWith("_")) return <em key={i}>{inline(part.slice(1, -1))}</em>;
    const [, words, href] = part.match(/^\[([^\]]+)\]\((.+)\)$/)!;
    return <a key={i} href={href} rel="noreferrer">{words}</a>;
  });
}

const languages: Record<string, string> = { python: "Python", bash: "Terminal", sql: "SQL", yaml: "YAML", json: "JSON", dockerfile: "Dockerfile" };

export function Code({ code, lang = "", run = false }: { code: string; lang?: string; run?: boolean }) {
  const tryIt = useContext(TryCode);
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(code).then(() => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, () => {});
  return (
    <div className="code-block">
      <div className="code-head">
        <span>{languages[lang] ?? ""}</span>
        <button type="button" className="link" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      </div>
      <pre><code>{code}</code></pre>
      {run && tryIt && <div className="code-try"><button type="button" className="main" onClick={() => tryIt({ title: "main.py", code })}>▶ Try it yourself</button></div>}
    </div>
  );
}

const item = /^( *)([-*]|\d+\.) +(.*)$/;
function list(lines: string[], key: number): React.ReactNode {
  const indent = lines[0]!.match(item)![1]!.length;
  const items: { text: string[]; under: string[] }[] = [];
  for (const line of lines) {
    const m = line.match(item);
    if (m && m[1]!.length <= indent) items.push({ text: [m[3]!], under: [] });
    else if (m || items.at(-1)!.under.length) items.at(-1)!.under.push(line);
    else items.at(-1)!.text.push(line.trim());
  }
  const ordered = /^ *\d/.test(lines[0]!);
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag key={key} start={ordered ? Number(lines[0]!.match(item)![2]!.slice(0, -1)) : undefined}>
      {items.map((it, i) => <li key={i}>{inline(it.text.join(" "))}{it.under.length > 0 && list(it.under, 0)}</li>)}
    </Tag>
  );
}

const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());

export function Markdown({ children }: { children: string }) {
  const lines = children.split("\n");
  const out: React.ReactNode[] = [];
  let i = 0;
  const take = (more: (line: string) => boolean) => {
    const start = i;
    while (i < lines.length && more(lines[i]!)) i++;
    return lines.slice(start, i);
  };
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) i++;
    else if (line.startsWith("```")) {
      const [lang = "", flag] = line.slice(3).trim().split(/\s+/);
      i++;
      out.push(<Code key={out.length} lang={lang} run={lang === "python" && flag === "run"} code={take((l) => !l.startsWith("```")).join("\n")} />);
      i++;
    } else if (line.startsWith("|")) {
      const [head, ...rows] = take((l) => l.startsWith("|")).filter((l) => !/^\|[\s:|-]+\|$/.test(l)).map(cells);
      out.push(
        <div className="table" key={out.length}>
          <table>
            <thead><tr>{head!.map((c, n) => <th key={n}>{inline(c)}</th>)}</tr></thead>
            <tbody>{rows.map((r, n) => <tr key={n}>{r.map((c, m) => <td key={m}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (item.test(line)) out.push(list(take((l) => item.test(l) || /^ {2,}\S/.test(l)), out.length));
    else if (/^#{1,6} /.test(line)) {
      out.push(<h3 key={out.length}>{inline(line.replace(/^#+ /, ""))}</h3>);
      i++;
    } else {
      const text = take((l) => Boolean(l.trim()) && !/^(```|\||#{1,6} )/.test(l) && !item.test(l));
      // A line that is only "**3. Words**" is the lesson's own section heading.
      const step = text.length === 1 && text[0]!.trim().match(/^\*\*(\d+)\. (.+?)\*\*$/);
      if (step) out.push(<h2 key={out.length} className="step"><span>{step[1]}</span> {inline(step[2]!)}</h2>);
      else out.push(<p key={out.length}>{text.flatMap((l, n) => (n ? [<br key={`br${n}`} />, <Fragment key={n}>{inline(l)}</Fragment>] : [<Fragment key={n}>{inline(l)}</Fragment>]))}</p>);
    }
  }
  return <div className="markdown">{out}</div>;
}
