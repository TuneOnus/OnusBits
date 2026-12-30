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
const MAX_OUTPUT = 20000;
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

// A lesson's program, run as a script. Its files are written to a folder that is emptied before every run.
const PY_SCRIPT = `
import asyncio, asyncio.base_events, builtins, os, shutil, sys, time, traceback

class _Wait:
    def select(self, timeout=None):
        if timeout: time.sleep(timeout)
        return []

# The browser has no event loop of Python's own, so asyncio.run gets a small one.
class _Loop(asyncio.base_events.BaseEventLoop):
    def __init__(self):
        super().__init__()
        self._selector = _Wait()
    def _process_events(self, events):
        pass

def _run_async(main, **_):
    loop = _Loop()
    asyncio.set_event_loop(loop)
    try:
        return loop.run_until_complete(main)
    finally:
        loop.close()

def _no_input(*_):
    raise RuntimeError("input() does not work here. Put the value in a variable instead.")

asyncio.run = _run_async
builtins.input = _no_input

def _script(code, folder, name):
    root = "/lab"
    os.chdir("/")
    shutil.rmtree(root, ignore_errors=True)
    os.makedirs(root)
    for module, loaded in list(sys.modules.items()):
        if str(getattr(loaded, "__file__", "")).startswith(root + "/"):
            del sys.modules[module]
    for path, text in _files.items():
        full = os.path.join(root, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w") as f:
            f.write(text)
    main = os.path.join(root, folder, name)
    os.chdir(root)
    old = sys.path[:]
    sys.path[:0] = [os.path.dirname(main), root]
    sys.argv = [main]
    try:
        exec(compile(code, main, "exec"), {"__name__": "__main__", "__file__": main})
        return True
    except SystemExit as e:
        return not e.code
    except BaseException as e:
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename.startswith(root)]
        line = getattr(e, "lineno", None) if isinstance(e, SyntaxError) else frames[-1].lineno if frames else None
        print(f"{type(e).__name__}: {e}" + (f" (line {line})" if line else ""), file=sys.stderr)
        return False
    finally:
        sys.path[:] = old
        sys.stdout.flush()
        sys.stderr.flush()
`;

async function boot(lang, script) {
  if (lang === "python") {
    const { loadPyodide } = await import("/pyodide/pyodide.mjs");
    py = await loadPyodide({ indexURL: "/pyodide/" });
    py.runPython(script ? PY_SCRIPT : PY_RUNNER);
  }
  cutNetwork();
}

let printed = 0;
function runScript({ id, code, files, folder, name }) {
  printed = 0;
  // Enough to read, and never so much that the page stops answering.
  const stream = (bad) => {
    const decoder = new TextDecoder();
    let left = "";
    const emit = (line) => { if (printed < MAX_OUTPUT && (printed += line.length + 1) > 0) send({ type: "out", id, bad, line: line.slice(0, MAX_OUTPUT) }); };
    return {
      write: (buffer) => {
        const lines = (left + decoder.decode(buffer, { stream: true })).split("\n");
        left = lines.pop();
        lines.forEach(emit);
        if (left.length > MAX_OUTPUT) { emit(left); left = ""; }
        return buffer.length;
      },
      // A last line with no newline, as from print(x, end=" "), is still output.
      end: () => { if (left) emit(left); left = ""; },
    };
  };
  const out = stream(false), err = stream(true);
  py.setStdout({ write: out.write });
  py.setStderr({ write: err.write });
  py.globals.set("_files", py.toPy(files ?? {}));
  let ok = false;
  try { ok = py.globals.get("_script")(code, folder ?? "", name ?? "main.py"); }
  catch (e) { send({ type: "out", id, bad: true, line: String(e).slice(0, MAX_LOG) }); }
  out.end();
  err.end();
  send({ type: "done", id, ok });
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
    try { await boot(data.lang, data.script); send({ type: "ready" }); }
    catch (e) { send({ type: "boot-error", error: String(e) }); }
    return;
  }
  if (data.type === "script") return runScript(data);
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
