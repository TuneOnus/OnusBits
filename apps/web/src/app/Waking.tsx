import type { ComponentProps } from "react";
import { wakeAddress } from "@/shared/server/wake";
import { Waiting } from "./Waiting";

/**
 * Lets the visitor's own browser knock on the API's /health once. A sleeping free server on Render turns away the
 * calls of a Cloudflare Worker, which come from shared addresses, and starts for a visitor's. A picture, because a page
 * that is still loading runs no code of its own. It never shows, and nothing is sent with it.
 */
export function Wake() {
  const at = wakeAddress();
  return at && <img src={at} alt="" hidden referrerPolicy="no-referrer" />;
}

/** Waiting, for what comes from the API. */
export const Waking = (props: ComponentProps<typeof Waiting>) => <><Waiting {...props} /><Wake /></>;
