import type { NextRequest } from "next/server";
import { change, whoIsIt } from "@/features/account/server";
import { problem } from "@/shared/server/http";

type Context = { params: Promise<{ action: string }> };
export const GET = async (req: NextRequest, { params }: Context) => ((await params).action === "me" ? whoIsIt(req) : problem(404, "Not found."));
export const POST = async (req: NextRequest, { params }: Context) => change(req, (await params).action);
