"use client";
import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { read, write } from "./storage";

type Look = "light" | "dark";
const ground: Record<Look, string> = { light: "#faf6eb", dark: "#151715" };

/** Runs in the head, before the page is drawn: the look this person chose, or the one of their device. */
export const themeScript = `(function () {
  var chosen;
  try { chosen = JSON.parse(localStorage.getItem(${JSON.stringify(`${brand.id}:theme`)})); } catch (e) {}
  if (chosen !== "light" && chosen !== "dark") chosen = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = chosen;
})()`;

const show = (look: Look) => {
  document.documentElement.dataset.theme = look;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", ground[look]));
};

/** One button for light and dark. Until it is pressed, the page follows the device. */
export function ThemeSwitch() {
  const [look, setLook] = useState<Look>("light");
  useEffect(() => {
    const device = window.matchMedia?.("(prefers-color-scheme: dark)");
    // Worked out again, not read from the page: React may have drawn the page anew without the mark.
    const apply = () => {
      const chosen = read<Look | "">("theme", "");
      const now = chosen === "light" || chosen === "dark" ? chosen : device?.matches ? "dark" : "light";
      show(now);
      setLook(now);
    };
    apply();
    device?.addEventListener("change", apply);
    addEventListener("storage", apply); // changed in another tab
    return () => { device?.removeEventListener("change", apply); removeEventListener("storage", apply); };
  }, []);
  const next = look === "dark" ? "light" : "dark";
  return (
    <button type="button" className="theme-switch" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={() => { write("theme", next); show(next); setLook(next); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {look === "dark" ? <><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></> : <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />}
      </svg>
    </button>
  );
}
