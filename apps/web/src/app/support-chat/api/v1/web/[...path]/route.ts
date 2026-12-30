import type { NextRequest } from "next/server";
import { passOn } from "@/features/support/server";

type Context = { params: Promise<{ path: string[] }> };
export const GET = async (req: NextRequest, { params }: Context) => passOn(req, "GET", (await params).path.join("/"));
export const POST = async (req: NextRequest, { params }: Context) => passOn(req, "POST", (await params).path.join("/"));
