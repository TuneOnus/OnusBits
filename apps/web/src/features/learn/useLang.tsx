"use client";
import { useEffect, useState } from "react";
import { getChoices, onChoices, saveChoices } from "@/features/interviewer";
import type { Coach } from "@/shared/types";

/** English or Tamil: the same choice as the interviewer's, kept in this browser. */
export function useLang(): Coach {
  const [lang, setLang] = useState<Coach>("en");
  useEffect(() => {
    setLang(getChoices().coach);
    return onChoices((c) => setLang(c.coach));
  }, []);
  return lang;
}

/** The two buttons that change it, in the shape they have in the mobile app. */
export function LangSwitch() {
  const lang = useLang();
  const pick = (coach: Coach) => saveChoices({ ...getChoices(), coach });
  return (
    <div className="lang-switch" role="group" aria-label="Language of lessons and hints">
      <button type="button" aria-label="English" aria-pressed={lang === "en"} onClick={() => pick("en")}>EN</button>
      <button type="button" aria-pressed={lang === "ta"} onClick={() => pick("ta")} lang="ta">தமிழ்</button>
    </div>
  );
}
