import type { NextRequest } from "next/server";
import { oneReport } from "@/features/account/server";

export const GET = async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => oneReport(req, (await params).id);
