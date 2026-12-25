import { readOwn, writeOwn } from "@/shared/storage";
import type { Doc } from "./types";

// Bind writes to the owner who opened the editor, even during a cross-tab logout.
export const getDocs = (owner: string) => readOwn<Doc[]>("resumes", [], owner);
export const saveDoc = (d: Doc, owner: string) =>
  writeOwn("resumes", [d, ...getDocs(owner).filter((x) => x.id !== d.id)], owner);
export const removeDoc = (id: string, owner: string) =>
  writeOwn("resumes", getDocs(owner).filter((x) => x.id !== id), owner);
