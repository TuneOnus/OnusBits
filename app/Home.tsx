"use client";
import type { ReactNode } from "react";
import { Dashboard } from "@/features/progress";
import { rounds } from "./rounds";

export const Home = ({ welcome }: { welcome: ReactNode }) => <Dashboard rounds={rounds} welcome={welcome} />;
