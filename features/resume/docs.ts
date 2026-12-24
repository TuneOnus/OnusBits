import { read, write } from "@/shared/storage";
import type { Doc } from "./types";

/** Newest first. Kept only in this browser. */
export const getDocs = () => read<Doc[]>("resumes", []);
export const saveDoc = (d: Doc) => write("resumes", [d, ...getDocs().filter((x) => x.id !== d.id)]);
export const removeDoc = (id: string) => write("resumes", getDocs().filter((x) => x.id !== id));
