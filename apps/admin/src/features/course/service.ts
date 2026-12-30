// The course: what people read under Courses on the website. Changes here are kept apart from the course file.
import { checkLayout, checkLesson, type Layout, type Lesson } from "@api/pages/course";
import { api } from "@/shared/api";

export { checkLayout, checkLesson, type Layout, type Lesson };
export type Words = NonNullable<Lesson["en"]>;
export type Lab = NonNullable<Lesson["lab"]>;
export type Item = { id: string; title: string; added: boolean; draft: boolean; edited: boolean; hidden: boolean; version: number };
export type Stage = { n: number; name: string; hold: boolean; added: boolean; lessons: Item[]; notes: Item[] };
/** One course people choose from: some of the stages. */
export type Track = { id: string; title: string; stages: number[]; hidden: boolean; added: boolean };
export type Course = { title: string; stages: Stage[]; general: Item[]; courses: Track[]; layoutVersion: number };
export type Opened = { id: string; stage: number; page: Lesson; version: number; added: boolean; draft: boolean; published: boolean; hidden: boolean };
export type Action = "publish" | "discard" | "reset";

const at = (id: string) => `/course/pages/${encodeURIComponent(id)}`;
export const readCourse = () => api<Course>("/course");
export const readLesson = (id: string) => api<Opened>(at(id));
export const addLesson = (stage: number, page: Lesson) => api<{ id: string }>("/course/pages", "POST", { stage, page });
export const saveDraft = (id: string, version: number, page: Lesson) => api<{ version: number }>(at(id), "PUT", { version, page });
export const act = (id: string, version: number, action: Action) => api<{ version: number }>(`${at(id)}/${action}`, "POST", { version });
export const setHidden = (id: string, version: number, hidden: boolean) => api<{ version: number }>(`${at(id)}/hidden`, "PUT", { version, hidden });
export const saveOrder = (stage: number, ids: string[]) => api<{ saved: number }>("/course/order", "PUT", { stage, ids });
export const saveLayout = (version: number, layout: Layout) => api<{ version: number }>("/course/layout", "PUT", { version, layout });
