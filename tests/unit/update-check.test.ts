import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { getGlobalPaths } from "../../src/core/paths.js";
import { runDailyUpdateCheck } from "../../src/core/update-check.js";

await describe("update-check", async () => {
  await it("checks remotely once per UTC day and serves cached result on same-day calls", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-update-"));
    try {
      const globalPaths = getGlobalPaths(tmp);
      let fetchCalls = 0;
      const mockFetch: typeof fetch = async () => {
        fetchCalls += 1;
        await Promise.resolve();
        return new Response(JSON.stringify({ version: "1.1.0" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      };

      const day1 = new Date("2027-01-02T10:00:00Z");
      const first = await runDailyUpdateCheck(globalPaths, {
        currentVersion: "1.0.0",
        now: day1,
        fetchImpl: mockFetch,
        env: {},
      });
      assert.equal(first.status, "update_available");
      assert.equal(first.from_cache, false);
      assert.equal(first.latest_version, "1.1.0");
      assert.equal(fetchCalls, 1);

      const sameDay = await runDailyUpdateCheck(globalPaths, {
        currentVersion: "1.0.0",
        now: new Date("2027-01-02T22:30:00Z"),
        fetchImpl: mockFetch,
        env: {},
      });
      assert.equal(sameDay.from_cache, true);
      assert.equal(sameDay.update_available, true);
      assert.equal(fetchCalls, 1);

      const nextDay = await runDailyUpdateCheck(globalPaths, {
        currentVersion: "1.0.0",
        now: new Date("2027-01-03T01:00:00Z"),
        fetchImpl: mockFetch,
        env: {},
      });
      assert.equal(nextDay.from_cache, false);
      assert.equal(fetchCalls, 2);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("rejects pre-release versions and fails open when offline", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-update-pre-"));
    try {
      const globalPaths = getGlobalPaths(tmp);
      const preFetch: typeof fetch = async () => {
        await Promise.resolve();
        return new Response(JSON.stringify({ version: "1.2.0-rc.1" }), { status: 200 });
      };

      const res = await runDailyUpdateCheck(globalPaths, {
        currentVersion: "1.0.0",
        now: new Date("2027-01-02T10:00:00Z"),
        fetchImpl: preFetch,
        env: {},
      });
      assert.equal(res.status, "offline_or_failed");
      assert.equal(res.update_available, false);

      const offlineFetch: typeof fetch = async () => {
        await Promise.resolve();
        throw new Error("network unreachable");
      };
      const offlineRes = await runDailyUpdateCheck(globalPaths, {
        currentVersion: "1.0.0",
        now: new Date("2027-01-02T10:00:00Z"),
        force: true,
        fetchImpl: offlineFetch,
        env: {},
      });
      assert.equal(offlineRes.status, "offline_or_failed");
      assert.equal(offlineRes.update_available, false);

      // Transient offline failures must NOT be cached for the rest of the UTC day
      let retryCalls = 0;
      const onlineAgainFetch: typeof fetch = async () => {
        retryCalls += 1;
        await Promise.resolve();
        return new Response(JSON.stringify({ version: "1.1.0" }), { status: 200 });
      };
      const recovered = await runDailyUpdateCheck(globalPaths, {
        currentVersion: "1.0.0",
        now: new Date("2027-01-02T10:05:00Z"),
        fetchImpl: onlineAgainFetch,
        env: {},
      });
      assert.equal(retryCalls, 1);
      assert.equal(recovered.status, "update_available");
      assert.equal(recovered.from_cache, false);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
