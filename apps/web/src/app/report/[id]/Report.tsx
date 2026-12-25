"use client";
import { rounds } from "@/app/rounds";
import type { Topics } from "@/features/questions/server";
import { ReportView } from "@/features/score";

export const Report = ({ id, topics }: { id: string; topics: Topics }) => <ReportView id={id} rounds={rounds} topics={topics} />;
