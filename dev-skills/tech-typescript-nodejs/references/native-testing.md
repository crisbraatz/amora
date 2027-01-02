# Node.js Native Test Runner (`node:test`)

Actionable guidance synthesized from the official Node.js `node:test` specification.

## Core Rules

1. **Prefer Built-in `node:test` and `node:assert/strict`**: Avoid external test frameworks unless a concrete feature gap exists. Import `{ describe, it, before, after, beforeEach, afterEach, mock }` from `node:test` and `assert` from `node:assert/strict`.
2. **Isolate Every Test**: Never share mutable global state or persistent filesystem directories across tests. Create temporary directories with `fs.mkdtemp(path.join(os.tmpdir(), "amora-test-"))` and clean them up in `afterEach` / `t.after(...)`.
3. **Register Cleanup with `t.after`**: Prefer `t.after(async () => ...)` inside each test context so resources (temp dirs, mock servers, child processes, lock files) are always released even if assertions fail midway.
4. **Always Await Subtests**: When using `await t.test("subtest name", async () => { ... })`, always `await` the returned promise so the parent test does not finish before subtests complete.
5. **Use Deterministic Time & Stubs**: Use `t.mock.method`, `t.mock.fn`, and `t.mock.timers` instead of real wall-clock sleeps or external network calls in unit tests. Always restore mocks cleanly (context-scoped `t.mock` auto-restores when the test ends).
6. **Run with Strict Exit Behavior**: Execute via `node --test` (with explicit globs such as `dist/tests/unit/**/*.test.js`). Never rely on test execution order; every test file must pass both standalone and in parallel runs.
7. **Test Failure Paths Explicitly**: Use `assert.rejects(fn, /expected pattern/)` and `assert.throws(fn, ErrorClass)` to assert exact error classes and messages rather than bare `try/catch` blocks.
