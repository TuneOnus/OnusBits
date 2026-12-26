// Serves the Python runtime and the web app's own code runner from this site. The runner is not a copy to edit.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/pyodide", { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"])
  cpSync(`node_modules/pyodide/${f}`, `public/pyodide/${f}`);
cpSync("../web/public/runner/worker.js", "public/runner/worker.js");
