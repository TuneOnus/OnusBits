"use client";
import type { Coach } from "@/shared/types";
import { Code } from "./Markdown";
import type { Lab } from "./types";

const says = {
  en: {
    title: "Lab code", run: "Run", key: "Needs your own Gemini key.", output: "Output from that run", how: "Run from the root of the code folder", also: "Not shown here",
    status: { run: "Recorded as run in the code repository", "not-run": "Not run yet", unknown: "No run recorded" },
  },
  ta: {
    title: "Lab code", run: "Run", key: "உங்க Gemini key வேணும்.", output: "ஓட்டினப்ப வந்த output", how: "Code folder-ஓட root-ல இருந்து ஓட்டுங்க", also: "இங்க காட்டாத files",
    status: { run: "ஓடிச்சுன்னு code repo-ல பதிவு", "not-run": "இன்னும் ஓட்டல", unknown: "ஓட்டின பதிவு இல்ல" },
  },
};

export function LabCode({ lab, lang }: { lab: Lab; lang: Coach }) {
  const say = says[lang];
  return (
    <section>
      <h2>{say.title}</h2>
      <p><span className="status" data-status={lab.status}>{say.status[lab.status]}</span>{lab.key && ` ${say.key}`}</p>
      {lab.status === "not-run" && lab.reason && <p className="muted" lang="en">{lab.reason}</p>}
      {lab.what[lang] && <p>{lab.what[lang]}</p>}
      {lab.files.map((f, i) => (
        <details key={f.name} className="file" open={i === 0}>
          <summary>{f.name}</summary>
          <Code code={f.text} />
        </details>
      ))}
      {lab.run && <><p>{say.how}</p><Code code={lab.run} /></>}
      {lab.output && <details className="file"><summary>{say.output}</summary><Code code={lab.output} /></details>}
      {lab.others.length > 0 && <p className="muted">{say.also}: {lab.others.join(", ")}</p>}
    </section>
  );
}
