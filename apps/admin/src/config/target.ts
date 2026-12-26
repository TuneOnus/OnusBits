// Which servers this build may talk to, and the one address it may run at. Exact addresses only, and no default:
// staff tokens go to these two servers and to nothing else. next.config.ts stops a build that is not allowed.
export type Target = {
  env: "staging" | "local";
  /** This admin's own address. */
  origin: string;
  /** TuneOnus core, where staff sign in. */
  core: string;
  /** The OnusBits API, with its path. */
  api: string;
  /** Central Admin's page for OnusBuy. */
  payments: string | null;
};

const servers = {
  staging: {
    // Core behind the staging gateway: the same site as every *.tuneonus.workers.dev, or the browser would not send
    // core's strict refresh cookie, and each reload would need a new sign-in.
    core: "https://tuneonus-api-router-staging.tuneonus.workers.dev",
    api: "https://onusbits-api.onrender.com/onusbits/v1",
    payments: "https://development-tuneonus-dashboard.tuneonus.workers.dev/commerce",
    origin: /^https:\/\/development-onusbits-admin\.tuneonus\.workers\.dev$/,
  },
  local: {
    core: "http://localhost:5001",
    api: "http://localhost:5000/onusbits/v1",
    payments: null,
    origin: /^http:\/\/localhost:\d{2,5}$/,
  },
};

/** The servers for these settings, or null when they are missing or not allowed. */
export function readTarget(env: string | undefined, origin: string | undefined, workersBranch?: string): Target | null {
  // A Cloudflare Builds job may use the approved staging branch only. Local/test builds have no CI branch.
  if (workersBranch && (workersBranch !== "development" || env !== "staging")) return null;
  if (env !== "staging" && env !== "local") return null;
  const { origin: allowed, ...rest } = servers[env];
  return origin && allowed.test(origin) ? { env, origin, ...rest } : null;
}

const built = readTarget(process.env.NEXT_PUBLIC_ADMIN_ENV, process.env.NEXT_PUBLIC_ADMIN_ORIGIN);

/** This build's servers. Null at any address but its own, so a copied build signs nobody in. */
export const currentTarget = () => (built && window.location.origin === built.origin ? built : null);
