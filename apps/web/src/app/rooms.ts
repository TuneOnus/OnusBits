import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { RoomProps } from "@/shared/types";

// Loaded only when a room opens, because editors and boards are big.
export const rooms: Record<string, ComponentType<RoomProps<any, any>>> = {
  coding: dynamic(() => import("@/features/coding").then((m) => m.CodingRoom)),
  "low-level-design": dynamic(() => import("@/features/classes").then((m) => m.ClassesRoom)),
  "system-design": dynamic(() => import("@/features/design").then((m) => m.DesignRoom)),
  "ai-build": dynamic(() => import("@/features/ai-skills").then((m) => m.BuildRoom)),
  "code-review": dynamic(() => import("@/features/ai-skills").then((m) => m.ReviewRoom)),
  resume: dynamic(() => import("@/features/resume").then((m) => m.ResumeRoom)),
  "tech-talk": dynamic(() => import("@/features/talk").then((m) => m.TechRoom)),
  behavioral: dynamic(() => import("@/features/talk").then((m) => m.BehavioralRoom)),
};
