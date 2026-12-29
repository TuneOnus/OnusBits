// The real OnusBits API code on a database in memory, and a stand-in for TuneOnus core. Nothing leaves this computer.
import { fork } from "node:child_process";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";

export const PAGE = "http://localhost:3000"; // jsdom's address
type Person = { id: number; name: string; email: string; role: string; twoFactor: boolean; products?: Record<string, string> };
const people: Record<string, Person> = {
  owner: { id: 1, name: "Test Owner", email: "owner@example.test", role: "superadmin", twoFactor: true },
  editor: { id: 2, name: "Test Editor", email: "editor@example.test", role: "admin", twoFactor: false, products: { onusbits: "editor" } },
  other: { id: 3, name: "Other Staff", email: "other@example.test", role: "admin", twoFactor: false, products: { skillonus: "staff" } },
};

/** Core's sign-in as services/api/src/auth/routes.ts in TuneOnus-Platform has it: short tokens, a strict cookie, two-step codes. */
export async function startCore() {
  const core = { url: "", down: false, commerce: null as object[] | null, tokens: new Map<string, Person>(), cookies: new Map<string, Person>(), logouts: 0 };
  let n = 0;
  const server = http.createServer(async (req, res) => {
    let text = "";
    for await (const part of req) text += part;
    const cors = req.headers.origin === PAGE ? { "access-control-allow-origin": PAGE, "access-control-allow-credentials": "true", "access-control-allow-headers": "authorization,content-type", "access-control-allow-methods": "GET,POST" } : {};
    const say = (status: number, body: object, more = {}) => res.writeHead(status, { "content-type": "application/json", ...cors, ...more }).end(JSON.stringify(body));
    if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
    if (core.down) return say(503, { message: "Unable to revoke session. Retry logout." });
    const cookie = /tuneonus_admin_rt=(\w+)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
    const token = req.headers.authorization?.slice(7) ?? "";
    const open = (user: Person) => {
      const [accessToken, rt] = [`token${++n}`, `cookie${n}`];
      core.tokens.set(accessToken, user);
      core.cookies.set(rt, user);
      say(200, { success: true, accessToken, user }, { "set-cookie": `tuneonus_admin_rt=${rt}; Path=/api/auth; HttpOnly; Secure; SameSite=Strict` });
    };
    const me = core.tokens.get(token);
    switch (`${req.method} ${req.url}`) {
      case "POST /api/auth/login": {
        const { email, password, code } = JSON.parse(text) as Record<string, string>;
        const user = Object.values(people).find((p) => p.email === email);
        if (!user || password !== "right password") return say(401, { success: false, message: "Invalid credentials" });
        if (user.twoFactor && code !== "123456") return say(401, { success: false, needCode: true, message: code ? "Wrong code. Try again." : "Enter the 6-digit code from your authenticator app" });
        return open(user);
      }
      case "POST /api/auth/refresh": {
        const user = core.cookies.get(cookie);
        core.cookies.delete(cookie);
        return user ? open(user) : say(401, { success: false, message: "Invalid refresh token" });
      }
      case "POST /api/auth/logout":
        core.logouts++;
        core.cookies.delete(cookie);
        core.tokens.delete(token);
        return say(200, { success: true }, { "set-cookie": "tuneonus_admin_rt=; Path=/api/auth; Max-Age=0" });
      case "GET /api/auth/me": return me ? say(200, { success: true, user: me }) : say(401, { success: false, message: "Invalid or expired token" });
      case "GET /api/admin/commerce":
        if (!me) return say(401, { message: "Invalid or expired token" });
        if (!core.commerce) return say(404, { error: "Not found" });
        return me.role === "superadmin" ? say(200, { data: core.commerce }) : say(403, { message: "Forbidden: Insufficient permissions" });
      default: return say(404, { error: "Not found" });
    }
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  core.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return Object.assign(core, { stop: () => server.close() });
}

export const WEB_SECRET = "synthetic-web-secret";
export async function startApi(coreUrl: string, more: Record<string, string> = {}) {
  const child = fork("src/testing/serve.ts", [], {
    cwd: "../../services/api", execArgv: ["--import", "tsx"], silent: true,
    env: { NODE_ENV: "test", PATH: process.env.PATH, WEB_SECRET, CORE_API_URL: coreUrl, ADMIN_ORIGINS: PAGE, ...more },
  });
  let log = "";
  child.stderr?.on("data", (d) => (log += d));
  const port = await Promise.race([
    once(child, "message").then(([p]) => p as number),
    once(child, "exit").then(() => { throw new Error(`The API did not start. Run npm ci in services/api first.\n${log}`); }),
  ]);
  return { url: `http://127.0.0.1:${port}/onusbits/v1`, stop: () => child.kill() };
}

/** A small course file at an address, as COURSE_URL gives one. */
export async function startCourse() {
  const words = (before: string) => ({ before, after: null, qa: [] });
  const page = (title: string) => ({ title, stage: 1, en: words(`About ${title}.`), ta: words(`${title} பத்தி.`) });
  const file = {
    id: "demo", title: "Demo", general: [],
    stages: [{ n: 1, name: "Basics", hold: false, lessons: [{ id: "1-1-1", title: "First" }, { id: "1-1-2", title: "Second" }], notes: [] }],
    pages: { "1-1-1": page("First"), "1-1-2": page("Second") },
  };
  const server = http.createServer((_req, res) => res.end(JSON.stringify(file))).listen(0, "127.0.0.1");
  await once(server, "listening");
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/course.json`, stop: () => server.close() };
}

/** fetch with a browser's rules: an Origin, a preflight, CORS on the answer, and cookies only where they are asked for. */
export function browserFetch() {
  const real = globalThis.fetch;
  const jar = new Map<string, string>(); // by server
  const calls: { method: string; url: string; headers: Record<string, string> }[] = [];
  async function run(input: string | URL, init: RequestInit = {}) {
    const url = String(input);
    const method = init.method ?? "GET";
    const { origin } = new URL(url);
    const given = (init.headers ?? {}) as Record<string, string>;
    const withCookies = init.credentials === "include";
    const allowed = (res: Response, what: string) => {
      const ok = res.headers.get("access-control-allow-origin") === PAGE && (!withCookies || res.headers.get("access-control-allow-credentials") === "true");
      if (!ok) throw new TypeError(`CORS: ${what} ${method} ${url}`);
    };
    if (["PUT", "DELETE"].includes(method) || Object.keys(given).length) {
      const ask = await real(url, { method: "OPTIONS", headers: { origin: PAGE, "access-control-request-method": method } });
      allowed(ask, "preflight");
      if (["PUT", "DELETE"].includes(method) && !ask.headers.get("access-control-allow-methods")?.includes(method)) throw new TypeError("CORS: method");
      for (const h of Object.keys(given)) if (!ask.headers.get("access-control-allow-headers")?.includes(h)) throw new TypeError(`CORS: header ${h}`);
    }
    const headers = { ...given, origin: PAGE, ...(withCookies && jar.has(origin) && { cookie: jar.get(origin)! }) };
    calls.push({ method, url, headers });
    const res = await real(url, { method, headers, body: init.body });
    allowed(res, "answer");
    const cookie = res.headers.get("set-cookie");
    if (withCookies && cookie) {
      if (/Max-Age=0/.test(cookie)) jar.delete(origin);
      else jar.set(origin, cookie.split(";")[0]);
    }
    return res;
  }
  return { fetch: run as typeof fetch, calls, jar, real };
}
