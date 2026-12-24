import type { NextRequest } from "next/server";
import { listRounds, saveRounds } from "@/features/account/server";

export const GET = (req: NextRequest) => listRounds(req);
export const POST = (req: NextRequest) => saveRounds(req);
