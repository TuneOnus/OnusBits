import type { NextRequest } from "next/server";
import { openCheckout, purchase } from "@/features/account/server";

export const GET = (req: NextRequest) => purchase(req);
export const POST = (req: NextRequest) => openCheckout(req);
