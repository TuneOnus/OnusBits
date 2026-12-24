import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { RoomProps } from "@/shared/types";

// Loaded only when a room opens, because editors and boards are big.
export const rooms: Record<string, ComponentType<RoomProps<any>>> = {
  coding: dynamic(() => import("@/features/coding").then((m) => m.CodingRoom)),
};
