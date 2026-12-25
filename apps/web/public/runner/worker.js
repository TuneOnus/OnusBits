// Runs the candidate's code in a browser worker. The page stops the worker when time runs out.
const NETWORK = ["fetch", "XMLHttpRequest", "WebSocket", "WebSocketStream", "WebTransport", "EventSource",
  "importScripts", "indexedDB", "caches", "Worker", "SharedWorker", "BroadcastChannel"];

function cutNetwork() {
  for (let o = self; o && o !== Object.prototype; o = Object.getPrototypeOf(o))
    for (const name of NETWORK) if (Object.hasOwn(o, name)) delete o[name];
  for (const name of NETWORK)
    Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
}

const send = self.postMessage.bind(self);
const MAX_LOG = 4000;
const text = (v) => { try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } };
let py;

const PY_RUNNER = `
import json, sys, io, time, traceback
_ns = {}
def _err():
    t, v, tb = sys.exc_info()
    lines = [f"line {f.lineno}" for f in traceback.extract_tb(tb) if f.filename == "solution.py"]
    if isinstance(v, SyntaxError) and v.lineno: lines = [f"line {v.lineno}"]
    return f"{t.__name__}: {v}" + (f" ({lines[-1]})" if lines else "")
def _load(code, name):
    global _ns
    _ns = {"__name__": "solution"}
    try:
        exec(compile(code, "solution.py", "exec"), _ns)
    except BaseException:
        return _err()
    return "" if callable(_ns.get(name)) else f"Function {name} was not found. Keep the function name as given."
def _run(name, args):
    out, old = io.StringIO(), sys.stdout
    sys.stdout = out
    r, err = None, ""
    t = time.perf_counter()
    try:
        r = json.dumps(_ns[name](*json.loads(args)))
    except BaseException:
        err = _err()
    ms = (time.perf_counter() - t) * 1000
    sys.stdout = old
    return json.dumps({"got": r, "error": err, "ms": ms, "log": out.getvalue()[:${MAX_LOG}]})
`;

async function boot(lang) {
  if (lang === "python") {
    const { loadPyodide } = await import("/pyodide/pyodide.mjs");
    py = await loadPyodide({ indexURL: "/pyodide/" });
    py.runPython(PY_RUNNER);
  }
  cutNetwork();
}

function loadJs(code, name) {
  try {
    const fn = new Function(`"use strict";\n${code}\n;return typeof ${name} === "function" ? ${name} : null;`)();
    return fn ? { fn } : { error: `Function ${name} was not found. Keep the function name as given.` };
  } catch (e) {
    return { error: String(e) };
  }
}

function runJs(fn, args) {
  let log = "";
  const keep = console.log;
  console.log = (...a) => { if (log.length < MAX_LOG) log += a.map((x) => typeof x === "string" ? x : text(x)).join(" ") + "\n"; };
  const t = performance.now();
  let got = null, error = "";
  try { got = JSON.stringify(fn(...args)) ?? null; } catch (e) { error = String(e); }
  const ms = performance.now() - t;
  console.log = keep;
  return { got, error, ms, log: log.slice(0, MAX_LOG) };
}

self.onmessage = async ({ data }) => {
  if (data.type === "boot") {
    try { await boot(data.lang); send({ type: "ready" }); }
    catch (e) { send({ type: "boot-error", error: String(e) }); }
    return;
  }
  const { id, lang, code, fn, tests } = data;
  let js;
  if (lang === "python") {
    const error = py.globals.get("_load")(code, fn);
    if (error) return send({ type: "load-error", id, error });
  } else {
    js = loadJs(code, fn);
    if (js.error) return send({ type: "load-error", id, error: js.error });
  }
  tests.forEach((args, index) => {
    const r = lang === "python"
      ? JSON.parse(py.globals.get("_run")(fn, JSON.stringify(args)))
      : runJs(js.fn, structuredClone(args));
    send({ type: "result", id, index, ...r });
  });
  send({ type: "done", id });
};
