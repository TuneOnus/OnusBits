import { cache } from "react";
import first from "@seed/pages/home.json";
import { pageWords } from "@/shared/server/words";

/** The words of the home page, changed from the admin. Its shape is checked by the API (services/api/src/pages/shapes.ts). */
export type HomeWords = typeof first;

export const getHome = cache(() => pageWords<HomeWords>("home", first));
