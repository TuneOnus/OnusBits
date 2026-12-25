// On Cloudflare only its own header can be believed: a visitor can start x-forwarded-for with any address.
const onCloudflare = () => globalThis.navigator?.userAgent === "Cloudflare-Workers";

export const addressOf = (req: Request) =>
  (onCloudflare() ? req.headers.get("cf-connecting-ip") : req.headers.get("x-forwarded-for")?.split(",")[0].trim()) || "local";
