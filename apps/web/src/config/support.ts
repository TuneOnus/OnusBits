// The support chat runs on OnusSync, TuneOnus's support service. Both values are public and set at build time.
// Without them there is no help page, no link to it and no request to OnusSync.
const url = process.env.NEXT_PUBLIC_ONUSSYNC_URL ?? "";
const appId = process.env.NEXT_PUBLIC_ONUSSYNC_APP_ID ?? "";

export const support = url && appId ? { url, appId } : null;
