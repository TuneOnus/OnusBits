import { api } from "@/shared/api";
import type { Changed, Question, Row, Saved, Status } from "./types";

const one = (kind: string, id: string) => `/questions/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`;

export const listQuestions = async () => (await api<{ questions: Row[] }>("/questions")).questions;
export const readQuestion = (kind: string, id: string) => api<Saved>(one(kind, id));
export const addQuestions = (kind: string, questions: Question[]) => api<{ added: number }>("/questions", "POST", { kind, questions });
export const saveQuestion = (kind: string, id: string, version: number, question: Question) => api<Changed>(one(kind, id), "PUT", { version, question });
export const setStatus = (kind: string, id: string, version: number, status: Status) => api<Changed>(`${one(kind, id)}/status`, "POST", { version, status });
export const deleteQuestion = (kind: string, id: string, version: number) => api<{ deleted: string }>(`${one(kind, id)}?version=${version}`, "DELETE");
