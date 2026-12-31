"use client";
import type { Coach } from "@/shared/types";
import { useContext } from "react";
import type { Program } from "@/features/runner";
import { Code, TryCode } from "./Markdown";
import type { Lab } from "./types";

const says = {
  en: {
    title: "Lab code", run: "Run", key: "Needs your own Gemini key.", output: "Output from that run", how: "Run from the root of the code folder", also: "Not shown here", here: "Run this code here",
    status: { run: "Run, with its output recorded", "not-run": "Not run yet", unknown: "No run recorded" },
  },
  ta: {
    title: "Lab code", run: "Run", key: "உங்க Gemini key வேணும்.", output: "ஓட்டினப்ப வந்த output", how: "Code folder-ஓட root-ல இருந்து ஓட்டுங்க", also: "இங்க காட்டாத files", here: "இங்கயே ஓட்டிப் பாருங்க",
    status: { run: "ஓடிச்சு, output பதிவு இருக்கு", "not-run": "இன்னும் ஓட்டல", unknown: "ஓட்டின பதிவு இல்ல" },
  },
};

/** The lab's program, with its files where the code folder would have them. */
function program(lab: Lab): Program | null {
  const target = lab.run.trim().match(/([\w./-]+\.py)$/)?.[1];
  if (!lab.browser || !target) return null;
  const at = target.lastIndexOf("/");
  const folder = target.slice(0, at + 1), name = target.slice(at + 1);
  const main = lab.files.find((f) => f.name === name);
  if (!main) return null;
  const files = Object.fromEntries(lab.files.map((f) => [f.name.includes("/") ? f.name : folder + f.name, f.text]));
  return { title: name, code: main.text, files, folder: folder.slice(0, -1), name };
}

export function LabCode({ lab, lang }: { lab: Lab; lang: Coach }) {
  const say = says[lang];
  const tryIt = useContext(TryCode);
  const runs = program(lab);
  return (
    <section>
      <h2>{say.title}</h2>
      <p><span className="status" data-status={lab.status}>{say.status[lab.status]}</span>{lab.key && ` ${say.key}`}</p>
      {lab.status === "not-run" && lab.reason && <p className="muted" lang="en">{lab.reason}</p>}
      {lab.what[lang] && <p>{lab.what[lang]}</p>}
      {runs && tryIt && <p><button type="button" className="main" onClick={() => tryIt(runs)}>▶ {say.here}</button></p>}
      {lab.files.map((f, i) => (
        <details key={f.name} className="file" open={i === 0}>
          <summary>{f.name}</summary>
          <Code code={f.text} lang={f.name.endsWith(".py") ? "python" : ""} />
        </details>
      ))}
      {lab.run && <><p>{say.how}</p><Code code={lab.run} lang="bash" /></>}
      {lab.output && <details className="file"><summary>{say.output}</summary><Code code={lab.output} /></details>}
      {lab.others.length > 0 && <p className="muted">{say.also}: {lab.others.join(", ")}</p>}
    </section>
  );
}
