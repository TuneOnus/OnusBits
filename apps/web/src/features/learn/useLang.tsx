"use client";
import { useEffect, useState } from "react";
import { getChoices, onChoices, saveChoices } from "@/features/interviewer";
import type { Coach } from "@/shared/types";

/** English or Tamil: the same choice as the interviewer's, with the two buttons that change it. */
export function useLang(): [Coach, React.ReactNode] {
  const [lang, setLang] = useState<Coach>("en");
  useEffect(() => {
    setLang(getChoices().coach);
    return onChoices((c) => setLang(c.coach));
  }, []);
  const pick = (coach: Coach) => saveChoices({ ...getChoices(), coach });
  const toggle = (
    <div className="bar">
      <button className="quiet" aria-pressed={lang === "en"} onClick={() => pick("en")}>English</button>
      <button className="quiet" aria-pressed={lang === "ta"} onClick={() => pick("ta")} lang="ta">தமிழ்</button>
    </div>
  );
  return [lang, toggle];
}
