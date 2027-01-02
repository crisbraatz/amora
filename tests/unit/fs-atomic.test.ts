import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  readJsonIfExists,
  withFileLock,
  writeFileAtomic,
  writeJsonAtomic,
} from "../../src/core/fs-atomic.js";

await describe("fs-atomic", async () => {
  await it("writes files and JSON atomically without leaving temp artifacts", async (t) => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "amora-atomic-"));
    t.after(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    const target = path.join(tmpDir, "nested", "settings.json");
    assert.equal(await readJsonIfExists(target), null);

    await writeJsonAtomic(target, { schema_version: "1.0", ok: true });
    const parsed = await readJsonIfExists<{ schema_version: string; ok: boolean }>(target);
    assert.deepEqual(parsed, { schema_version: "1.0", ok: true });

    await writeFileAtomic(target, '{"updated":true}\n');
    const files = await fs.readdir(path.dirname(target));
    assert.deepEqual(files, ["settings.json"]);
  });

  await it("serializes concurrent operations with lockdir and recovers stale locks", async (t) => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "amora-lock-"));
    t.after(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    const lockDir = path.join(tmpDir, "shared.lock");
    const events: string[] = [];

    await Promise.all([
      withFileLock(lockDir, async () => {
        events.push("first-start");
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 60);
        });
        events.push("first-end");
      }),
      withFileLock(lockDir, async () => {
        events.push("second-start");
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 20);
        });
        events.push("second-end");
      }),
    ]);

    // Either first completes before second starts, or vice versa (strict mutual exclusion)
    assert.equal(events.length, 4);
    assert.ok(
      (events[0] === "first-start" && events[1] === "first-end") ||
        (events[0] === "second-start" && events[1] === "second-end"),
      `Expected non-overlapping lock execution, got: ${JSON.stringify(events)}`,
    );

    // Simulate a crashed stale lock and confirm automatic recovery
    await fs.mkdir(lockDir, { recursive: true });
    await fs.writeFile(
      path.join(lockDir, "owner.json"),
      JSON.stringify({ pid: 999999, acquired_at: "2020-01-01T00:00:00.000Z" }),
      "utf8",
    );

    const recovered = await withFileLock(
      lockDir,
      () => Promise.resolve("ok"),
      { staleAfterMs: 1000, timeoutMs: 2000 },
    );
    assert.equal(recovered, "ok");
  });
});
