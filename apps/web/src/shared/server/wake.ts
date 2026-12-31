/** Where a visitor's browser can wake the API, or null when it doesn't sleep. Only Render's free addresses do. */
export function wakeAddress() {
  const url = URL.parse(process.env.API_URL ?? "");
  return url && (url.hostname.endsWith(".onrender.com") || url.hostname === "127.0.0.1") ? `${url.origin}/health` : null;
}
