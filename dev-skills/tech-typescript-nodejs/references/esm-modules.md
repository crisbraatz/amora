# Native ECMAScript Modules in Node.js

Actionable guidance synthesized from the official Node.js ECMAScript Modules specification.

## Core Rules

1. **Declare ESM Explicitly**: Set `"type": "module"` in `package.json` so all `.js` files are treated as native ESM without requiring `.mjs` extensions on every source file.
2. **Always Use `node:` Protocol for Built-ins**: Import built-in modules with explicit `node:` specifiers (`import fs from "node:fs/promises"`, `import path from "node:path"`, `import crypto from "node:crypto"`). This prevents accidental shadowing by third-party packages and makes built-in dependencies unmistakable.
3. **Use Explicit Relative File Extensions**: ESM resolution does not guess extensions or implicit `index.js` directory imports. Always write explicit extensions on relative imports (`.js` when compiling with `tsc` under `NodeNext`, or `.ts` only when using Node type-stripping with `rewriteRelativeImportExtensions`).
4. **Define Package Entrypoints via `exports`**: Restrict internal module access by declaring an explicit `"exports"` map in `package.json` instead of relying on deep relative imports from consumers.
5. **Avoid CommonJS Globals**: `__filename` and `__dirname` do not exist in standard ESM; use `import.meta.dirname`, `import.meta.filename`, or `fileURLToPath(import.meta.url)` from `node:url`.
6. **JSON Imports**: Prefer explicit `fs.readFile` + `JSON.parse` for mutable runtime files (configs, manifests, session state) so reads are never cached across filesystem updates; reserve `import data from "./file.json" with { type: "json" }` strictly for immutable static assets.
7. **Deterministic Resolution**: Keep module graphs acyclic. Avoid top-level side effects (file writes, network calls, `process.exit`) inside library modules so importing modules in tests remains pure and fast.
