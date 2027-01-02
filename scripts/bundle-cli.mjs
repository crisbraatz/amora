#!/usr/bin/env node
/**
 * Bundles Amora's interactive Ink 8 / React 19 TUI entrypoint (`src/cli/index.ts`)
 * into a single self-contained ESM file (`dist/src/cli/index.js`) so release
 * archives require zero `node_modules/` and zero OS-specific native binaries.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..");

const reactDevtoolsStubPlugin = {
  name: "stub-optional-react-devtools-core",
  setup(buildCtx) {
    buildCtx.onResolve({ filter: /^react-devtools-core$/ }, () => ({
      path: "react-devtools-core",
      namespace: "amora-stub",
    }));
    buildCtx.onLoad({ filter: /.*/, namespace: "amora-stub" }, () => ({
      contents: "export default undefined;",
      loader: "js",
    }));
  },
};

await build({
  entryPoints: [path.join(REPO_ROOT, "src", "cli", "index.ts")],
  outfile: path.join(REPO_ROOT, "dist", "src", "cli", "index.js"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node26",
  jsx: "automatic",
  sourcemap: false,
  minify: false,
  banner: {
    js: "import { createRequire as __amoraCreateRequire } from 'node:module'; const require = __amoraCreateRequire(import.meta.url);",
  },
  plugins: [reactDevtoolsStubPlugin],
});
