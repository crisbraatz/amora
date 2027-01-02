import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkEnvironment,
  extractSemVerToken,
  isWindowsStoreStubPath,
  REQUIRED_SKILLSPECTOR_VERSION,
  type CommandRunner,
} from "../../src/core/env-check.js";

await describe("env-check", async () => {
  await it("detects Microsoft Store Python stub paths on Windows", () => {
    assert.equal(
      isWindowsStoreStubPath("C:\\Users\\dev\\AppData\\Local\\Microsoft\\WindowsApps\\python3.exe"),
      true,
    );
    assert.equal(isWindowsStoreStubPath("C:\\Python313\\python.exe"), false);
  });

  await it("extracts semantic version tokens from tool outputs", () => {
    assert.equal(extractSemVerToken("git version 2.49.0"), "2.49.0");
    assert.equal(extractSemVerToken("SkillSpector v2.14.0"), "2.14.0");
    assert.equal(extractSemVerToken("skillspector 2.14.0"), "2.14.0");
    assert.equal(extractSemVerToken("uv 0.14.0 (abc1234)"), "0.14.0");
    assert.equal(extractSemVerToken("no version here"), null);
  });

  await it("passes on POSIX when all mandatory dependencies meet LTS/STS and pinned versions", async () => {
    const runner: CommandRunner = async (cmd, args) => {
      await Promise.resolve();
      if (cmd === "git") {
        return { ok: true, stdout: "git version 2.49.0", stderr: "", exitCode: 0 };
      }
      if (cmd === "python3" && args[0] === "-c") {
        return {
          ok: true,
          stdout: JSON.stringify({
            version: "3.13.2",
            prerelease: false,
            executable: "/usr/bin/python3",
            sqlite: "3.49.0",
            fts5: true,
          }),
          stderr: "",
          exitCode: 0,
        };
      }
      if (cmd === "uv") {
        return { ok: true, stdout: "uv 0.14.0", stderr: "", exitCode: 0 };
      }
      if (cmd === "skillspector") {
        return { ok: true, stdout: `skillspector ${REQUIRED_SKILLSPECTOR_VERSION}`, stderr: "", exitCode: 0 };
      }
      return { ok: false, stdout: "", stderr: "not found", exitCode: 127 };
    };

    const report = await checkEnvironment({
      platform: "darwin",
      runner,
      nodeVersionOverride: "26.15.1",
    });

    assert.equal(report.ok, true);
    assert.equal(report.tools.git.ok, true);
    assert.equal(report.tools.node.ok, true);
    assert.equal(report.tools.python.ok, true);
    assert.equal(report.tools.python.command, "python3");
    assert.equal(report.tools.uv.ok, true);
    assert.equal(report.tools.skillspector.ok, true);
  });

  await it("uses py -3 on Windows and skips WindowsApps stub", async () => {
    const runner: CommandRunner = async (cmd, args) => {
      await Promise.resolve();
      if (cmd === "git") {
        return { ok: true, stdout: "git version 2.49.0.windows.1", stderr: "", exitCode: 0 };
      }
      if (cmd === "py" && args[0] === "-3") {
        return {
          ok: true,
          stdout: JSON.stringify({
            version: "3.13.1",
            prerelease: false,
            executable: "C:\\Users\\dev\\AppData\\Local\\Microsoft\\WindowsApps\\python3.exe",
            sqlite: "3.48.0",
            fts5: true,
          }),
          stderr: "",
          exitCode: 0,
        };
      }
      if (cmd === "python") {
        return {
          ok: true,
          stdout: JSON.stringify({
            version: "3.13.1",
            prerelease: false,
            executable: "C:\\Python313\\python.exe",
            sqlite: "3.48.0",
            fts5: true,
          }),
          stderr: "",
          exitCode: 0,
        };
      }
      if (cmd === "uv") {
        return { ok: true, stdout: "uv 0.14.0", stderr: "", exitCode: 0 };
      }
      if (cmd === "skillspector") {
        return { ok: true, stdout: `skillspector ${REQUIRED_SKILLSPECTOR_VERSION}`, stderr: "", exitCode: 0 };
      }
      return { ok: false, stdout: "", stderr: "not found", exitCode: 1 };
    };

    const report = await checkEnvironment({
      platform: "win32",
      runner,
      nodeVersionOverride: "26.15.1",
    });

    assert.equal(report.ok, true);
    assert.equal(report.tools.python.command, "python");
  });

  await it("blocks pre-release runtimes, missing FTS5, and unpinned SkillSpector versions", async () => {
    const runner: CommandRunner = async (cmd) => {
      await Promise.resolve();
      if (cmd === "git") {
        return { ok: true, stdout: "git version 2.50.0-rc1", stderr: "", exitCode: 0 };
      }
      if (cmd === "python3") {
        return {
          ok: true,
          stdout: JSON.stringify({
            version: "3.13.0",
            prerelease: false,
            executable: "/usr/bin/python3",
            sqlite: "3.45.0",
            fts5: false,
          }),
          stderr: "",
          exitCode: 0,
        };
      }
      if (cmd === "uv") {
        return { ok: true, stdout: "uv 0.14.0", stderr: "", exitCode: 0 };
      }
      if (cmd === "skillspector") {
        return { ok: true, stdout: "skillspector 2.13.0", stderr: "", exitCode: 0 };
      }
      return { ok: false, stdout: "", stderr: "", exitCode: 1 };
    };

    const report = await checkEnvironment({
      platform: "linux",
      runner,
      nodeVersionOverride: "26.15.1",
    });

    assert.equal(report.ok, false);
    assert.equal(report.tools.git.ok, false);
    assert.equal(report.tools.python.ok, false);
    assert.equal(report.tools.skillspector.ok, false);
  });
});
