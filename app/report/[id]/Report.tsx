"use client";
import { rounds } from "@/app/rounds";
import { ReportView } from "@/features/score";

export const Report = ({ id }: { id: string }) => <ReportView id={id} rounds={rounds} />;
