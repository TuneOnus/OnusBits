import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Worker as NodeWorker } from "node:worker_threads";

// Runs the real public/runner/worker.js in a Node thread, with the few names a browser gives it.
const source = readFileSync(resolve("public/runner/worker.js"), "utf8")
  .replace('import("/pyodide/pyodide.mjs")', `import(${JSON.stringify(resolve("node_modules/pyodide/pyodide.mjs"))})`)
  .replace('indexURL: "/pyodide/"', `indexURL: ${JSON.stringify(resolve("node_modules/pyodide") + "/")}`);
const shim = `
const { parentPort } = require("node:worker_threads");
globalThis.self = globalThis;
globalThis.postMessage = (m) => parentPort.postMessage(m);
parentPort.on("message", (data) => self.onmessage({ data }));
`;

export class BrowserWorker extends EventTarget {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  private w = new NodeWorker(shim + source, { eval: true });
  constructor(_url?: string, _options?: unknown) {
    super();
    this.w.on("message", (data) => {
      const e = new MessageEvent("message", { data });
      this.onmessage?.(e);
      this.dispatchEvent(e);
    });
    this.w.on("error", (e) => this.onerror?.(e));
  }
  postMessage(m: unknown) { this.w.postMessage(m); }
  terminate() { void this.w.terminate(); }
}
