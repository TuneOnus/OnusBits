"use client";
import type { ReactNode } from "react";
import type { Topics } from "@/features/questions/server";
import { Dashboard } from "@/features/progress";
import { rounds } from "./rounds";

export const Home = ({ topics, welcome }: { topics: Topics; welcome: ReactNode }) => <Dashboard rounds={rounds} topics={topics} welcome={welcome} />;
