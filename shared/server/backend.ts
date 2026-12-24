import { addressOf } from "./http";

// The OnusBits API (services/api). Without API_URL the app runs alone: starter questions, no accounts.
const base = () => (process.env.API_URL ?? "").replace(/\/+$/, "");
export const hasBackend = () => base() !== "";

// A sleeping free server takes about a minute to wake.
export const backend = (path: string, init: RequestInit = {}) =>
  fetch(base() + path, { redirect: "error", signal: AbortSignal.timeout(70_000), ...init });

/** For calls made for one person: the API limits tries by their address, and believes it only with the secret. */
export const onBehalfOf = (req: Request) => ({
  "x-onusbits-web": process.env.API_SECRET ?? "",
  "x-onusbits-client-ip": addressOf(req),
});
