import type { ComponentProps } from "react";
import { wakeAddress } from "@/shared/server/wake";
import { Knock } from "./Knock";
import { Waiting } from "./Waiting";

/**
 * Lets the visitor's own browser knock at the API's /health. A sleeping free server on Render turns away the calls of
 * a Cloudflare Worker and stays asleep, but starts for a visitor's.
 */
export function Wake() {
  const at = wakeAddress();
  return at && <Knock at={at} />;
}

/** Waiting, for what comes from the API. */
export const Waking = (props: ComponentProps<typeof Waiting>) => <><Waiting {...props} /><Wake /></>;
