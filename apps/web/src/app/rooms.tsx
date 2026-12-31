import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { RoomProps } from "@/shared/types";
import { Waiting } from "./Waiting";

const loading = () => <main className="page"><Waiting what="exercise" shape="exercise" /></main>;

// Loaded only when a room opens, because editors and boards are big.
export const rooms: Record<string, ComponentType<RoomProps<any, any>>> = {
  coding: dynamic(() => import("@/features/coding").then((m) => m.CodingRoom), { loading }),
  "low-level-design": dynamic(() => import("@/features/classes").then((m) => m.ClassesRoom), { loading }),
  "system-design": dynamic(() => import("@/features/design").then((m) => m.DesignRoom), { loading }),
  "ai-build": dynamic(() => import("@/features/ai-skills").then((m) => m.BuildRoom), { loading }),
  "code-review": dynamic(() => import("@/features/ai-skills").then((m) => m.ReviewRoom), { loading }),
  resume: dynamic(() => import("@/features/resume").then((m) => m.ResumeRoom), { loading }),
  "tech-talk": dynamic(() => import("@/features/talk").then((m) => m.TechRoom), { loading }),
  behavioral: dynamic(() => import("@/features/talk").then((m) => m.BehavioralRoom), { loading }),
};
