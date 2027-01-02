# Bundling Ink + React CLIs into a Single ESM File with esbuild

## Node.js Single-File ESM Bundle Strategy

- Keep `tsc -p tsconfig.json` for strict TypeScript checking, tests, and `amora-core` compilation.
- Bundle the interactive TUI CLI entrypoint (`src/cli/index.ts`) with `esbuild` into `dist/src/cli/index.js` so release archives ship zero `node_modules/` directories and zero OS-specific native binaries:
  - `bundle: true`
  - `platform: "node"`
  - `format: "esm"`
  - `target: "node26"`
  - `jsx: "automatic"`
  - `banner: { js: "import { createRequire as __amoraCreateRequire } from 'node:module'; const require = __amoraCreateRequire(import.meta.url);" }` (safely bridges any CJS dependencies inside ESM bundles without runtime `Dynamic require` errors).
- Guard `react-devtools-core` (an optional dev-only dependency referenced conditionally by Ink) via an esbuild plugin or alias/stub so production bundles remain minimal and fail-free without dev tools installed.
- Preserve executable entrypoints cleanly: keep `package.json` `"type": "module"` and verify the bundled CLI launches directly with `node dist/src/cli/index.js` in an isolated directory with no `node_modules/` present.
