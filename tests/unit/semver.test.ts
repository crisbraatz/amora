import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertStableSemVer,
  compareSemVer,
  formatSemVer,
  isAtLeastVersion,
  isStableSemVer,
  parseSemVer,
} from "../../src/shared/semver.js";

await describe("semver", async () => {
  await it("parses valid stable and pre-release semantic versions", () => {
    const stable = parseSemVer("v26.15.1");
    assert.ok(stable !== null);
    assert.equal(stable.major, 26);
    assert.equal(stable.minor, 15);
    assert.equal(stable.patch, 1);
    assert.equal(stable.prerelease, null);
    assert.equal(formatSemVer(stable), "26.15.1");

    const pre = parseSemVer("2.0.0-rc.1+build.42");
    assert.ok(pre !== null);
    assert.equal(pre.prerelease, "rc.1");
    assert.equal(pre.build, "build.42");
    assert.equal(formatSemVer(pre), "2.0.0-rc.1+build.42");
  });

  await it("rejects invalid version strings", () => {
    assert.equal(parseSemVer("not-a-version"), null);
    assert.equal(parseSemVer("1.2"), null);
    assert.equal(parseSemVer("01.2.3"), null);
  });

  await it("blocks all pre-release channels under Amora LTS/STS policy", () => {
    for (const candidate of [
      "1.0.0-alpha.1",
      "1.0.0-beta.2",
      "26.0.0-rc.0",
      "2.1.0-canary.20270102",
      "3.0.0-nightly.1",
      "1.4.0-preview.1",
      "1.4.0-next.0",
    ]) {
      assert.equal(isStableSemVer(candidate), false, `Expected ${candidate} to be blocked`);
      assert.throws(() => assertStableSemVer(candidate), /prohibited by Amora policy/);
    }

    assert.equal(isStableSemVer("26.15.1"), true);
    assert.equal(assertStableSemVer("v26.15.1").major, 26);
  });

  await it("compares semantic versions deterministically", () => {
    const v1 = parseSemVer("1.2.3");
    const v2 = parseSemVer("1.2.4");
    const v3 = parseSemVer("1.2.3-rc.1");
    assert.ok(v1 !== null && v2 !== null && v3 !== null);
    assert.equal(compareSemVer(v1, v2), -1);
    assert.equal(compareSemVer(v2, v1), 1);
    assert.equal(compareSemVer(v1, v1), 0);
    assert.equal(compareSemVer(v3, v1), -1);
    assert.equal(isAtLeastVersion("26.15.1", "26.0.0"), true);
    assert.equal(isAtLeastVersion("24.24.0", "26.0.0"), false);
  });
});
