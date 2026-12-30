// The support chat through OnusSync, TuneOnus's support service. Staging only, for one signed-in test account.
// Server side only: none of these values is ever sent to a browser.
export type Chat = { url: string; appId: string; user: string };

const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const staging = /^https:\/\/([a-z0-9-]+\.)*([a-z0-9-]+-)?staging(-[a-z0-9-]+)?(\.[a-z0-9-]+)+$/;
// The public site is on neither, so the chat stays off there whatever its settings say.
const previewHost = /^(([a-z0-9-]+\.)+workers\.dev|(localhost|127\.0\.0\.1)(:\d+)?)$/;

/** All three settings, each in its right shape, or no chat. The address must name OnusSync's staging. */
export function chatSettings(env: Record<string, string | undefined> = process.env): Chat | null {
  const { PREVIEW_ONUSSYNC_URL: url = "", PREVIEW_ONUSSYNC_APP_ID: appId = "", PREVIEW_CHAT_USER: user = "" } = env;
  if (!staging.test(url) && !local.test(url)) return null;
  return /^wa_[A-Za-z0-9_-]{13,61}$/.test(appId) && /^[a-z][a-z0-9_]{3,29}$/.test(user) ? { url, appId, user } : null;
}

/** The chat at this address of the site. */
export const chatAt = (host: string | null) => (host && previewHost.test(host) ? chatSettings() : null);
