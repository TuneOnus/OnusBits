import { api } from "@/shared/api";

/** All the API gives about a person. It sends no password, session, round, report or resume. */
export type User = { id: string | number; username: string; joined: string; rounds: number; blocked: boolean; aiToday: number };
export type UserPage = { users: User[]; total: number; blocked: number; next: User["id"] | null };

export const listUsers = (search = "", before: UserPage["next"] = null, onlyBlocked = false) =>
  api<UserPage>(`/users?${new URLSearchParams({ search, ...(onlyBlocked && { blocked: "true" }), ...(before !== null && { before: String(before) }) })}`);
export const setBlocked = (id: User["id"], blocked: boolean) => api<Pick<User, "id" | "username" | "blocked">>(`/users/${encodeURIComponent(id)}/blocked`, "POST", { blocked });
