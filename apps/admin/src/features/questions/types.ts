// Questions as the OnusBits API holds them (services/api/README.md).
export type Status = "draft" | "published" | "hidden";
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type Question = { [key: string]: Json };
export type Row = {
  kind: string; id: string; title: string; about: string; level: string; minutes: number; group: string;
  status: Status; released: boolean; version: number; updatedAt: string;
};
/** `released`: people could see it at some time, so it can be hidden but not deleted. */
export type Saved = { question: Question; status: Status; released: boolean; version: number; updatedAt: string };
export type Changed = Omit<Saved, "question">;
