"use client";
import type { ReactNode } from "react";
import type { Topics } from "@/features/questions/server";
import { Continue, Dashboard } from "@/features/progress";
import { rounds } from "./rounds";

export const Home = ({ topics, welcome }: { topics: Topics; welcome: ReactNode }) => <Dashboard rounds={rounds} topics={topics} welcome={welcome} />;

// Here, because a round carries functions that a server page cannot pass on.
export const ContinueHere = ({ topics }: { topics: Topics }) => <Continue rounds={rounds} topics={topics} />;
