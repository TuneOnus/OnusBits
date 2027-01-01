"use client";
import { useState } from "react";
import { Ticks } from "@/shared/Ticks";
import type { Coach } from "@/shared/types";
import type { CodingWork, Problem } from "./types";

export function Explanation({ p, lang, codeLang }: { p: Problem; lang: Coach; codeLang: CodingWork["codeLang"] }) {
  return (
    <>
      <p lang={lang}><strong>Pattern: {p.pattern[lang]}</strong></p>
      <ol lang={lang}>{p.explain[lang].map((x) => <li key={x}><Ticks>{x}</Ticks></li>)}</ol>
      <pre>{p.solution[codeLang]}</pre>
      {p.approaches && p.approaches.length > 0 && (
        <div className="approaches">
          <h3>{lang === "ta" ? "எல்லா வழிகளும்: சாதாரணத்துல இருந்து best வரை" : "All the ways, from simple to best"}</h3>
          {p.approaches.map((a, i) => (
            <details key={a.name.en} open={i === 0}>
              <summary><span lang={lang}>{i + 1}. {a.name[lang]}</span><small>{a.time} time · {a.space} memory</small></summary>
              <p lang={lang}><Ticks>{a.idea[lang]}</Ticks></p>
              <pre>{a.python}</pre>
            </details>
          ))}
        </div>
      )}
    </>
  );
}

export function Details({ question: p, work, coach }: { question: Problem; work: CodingWork; coach: Coach }) {
  const { submission: s } = work;
  const [lang, setLang] = useState(coach);
  return (
    <>
      <section>
        <h2>Your code</h2>
        {s ? (
          <>
            <p>
              <strong className={s.passed === s.total ? "good" : "bad"}>{s.passed} of {s.total} tests passed.</strong> {s.firstProblem}
            </p>
            <p>
              You said {s.time} time and {s.space} extra memory. The target is {p.time.best} and {p.space.best}
              {(p.time.fine || p.space.fine) && `, and ${[...(p.time.fine ?? []).map((x) => `${x} time`), ...(p.space.fine ?? []).map((x) => `${x} memory`)].join(" or ")} is acceptable`}.
            </p>
          </>
        ) : (
          <p>You finished without submitting, so the tests and complexity count as 0.</p>
        )}
        <details><summary>Show what you wrote</summary><pre>{work.code}</pre></details>
      </section>
      <section>
        <div className="bar">
          <h2>How it works</h2>
          <button className="quiet" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
          <button className="quiet" aria-pressed={lang === "ta"} onClick={() => setLang("ta")} lang="ta">தமிழ்</button>
        </div>
        <Explanation p={p} lang={lang} codeLang={work.codeLang} />
      </section>
    </>
  );
}
