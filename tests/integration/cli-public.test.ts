import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { promisify } from "node:util";
import { collectDoctorData } from "../../src/cli/doctor.js";
import { runCli } from "../../src/cli/index.js";
import { executeAmoraUninstall } from "../../src/cli/uninstall.js";
import { executeAmoraUpdate } from "../../src/cli/update.js";
import { putCatalogSkill } from "../../src/core/catalog/store.js";
import {
  REQUIRED_SKILLSPECTOR_VERSION,
  type CommandRunner,
} from "../../src/core/env-check.js";
import { getGlobalPaths } from "../../src/core/paths.js";
import { runPreflight } from "../../src/core/preflight.js";
import { createSession, destroySession } from "../../src/core/session/store.js";

const execFileAsync = promisify(execFile);

async function buildMockPosixReleaseTarGz(
  tmpDir: string,
  options: { readonly includeAllDirs: boolean },
): Promise<Buffer> {
  const stage = await fs.mkdtemp(path.join(tmpDir, "mock-release-"));
  try {
    await fs.mkdir(path.join(stage, "runtime", "dist", "src", "cli"), { recursive: true });
    await fs.writeFile(path.join(stage, "runtime", "dist", "src", "cli", "index.js"), "// v1.1.0\n", "utf8");
    await fs.mkdir(path.join(stage, "engine", "protocols"), { recursive: true });
    await fs.writeFile(path.join(stage, "engine", "protocols", "core-invariants.md"), "# core\n", "utf8");
    await fs.mkdir(path.join(stage, "commands"), { recursive: true });
    await fs.writeFile(path.join(stage, "commands", "amora.md"), "# amora\n", "utf8");
    if (options.includeAllDirs) {
      await fs.mkdir(path.join(stage, "skills", "level-1", "sample"), { recursive: true });
      await fs.writeFile(path.join(stage, "skills", "level-1", "sample", "SKILL.md"), "# l1\n", "utf8");
    }
    await fs.writeFile(path.join(stage, "LICENSE"), "MIT\n", "utf8");
    const archiveName = `mock-${String(Date.now())}-${Math.random().toString(16).slice(2)}.tar.gz`;
    const archivePath = path.join(tmpDir, archiveName);
    await execFileAsync("tar", ["-czf", archiveName, "-C", path.basename(stage), "."], {
      cwd: tmpDir,
    });
    return await fs.readFile(archivePath);
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}

function createHealthyEnvRunner(): CommandRunner {
  return async (cmd, args) => {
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
    return { ok: false, stdout: "", stderr: "", exitCode: 1 };
  };
}

await describe("flagless public TUI entrypoint (amora) and underlying doctor/update/uninstall services", async () => {
  await it("rejects CLI flags cleanly, degrades in non-TTY with OS locale, and executes doctor, atomic update, and global-only uninstall", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-cli-"));
    try {
      const amoraHome = path.join(tmp, "amora-home");
      const fakeHome = path.join(tmp, "fake-home");
      const projectRepo = path.join(tmp, "user-project");
      await fs.mkdir(path.join(fakeHome, ".claude"), { recursive: true });
      await fs.writeFile(path.join(fakeHome, ".claude", "settings.json"), "{}", "utf8");
      await fs.mkdir(path.join(projectRepo, ".amora"), { recursive: true });
      await fs.writeFile(path.join(projectRepo, ".amora", "project.json"), '{"schema_version":"1.0"}', "utf8");

      const envCheckOptions = {
        platform: "darwin" as const,
        runner: createHealthyEnvRunner(),
        nodeVersionOverride: "26.15.1",
      };

      const baseOpts = {
        amoraHome,
        homeDir: fakeHome,
        platform: "darwin" as const,
        currentVersion: "1.0.0",
        skipSystemAppProbe: true,
        isTty: false,
        env: { AMORA_DISABLE_UPDATE_CHECK: "1", PATH: "", LANG: "en_US.UTF-8" },
        envCheckOptions,
      };

      // 1. Non-TTY `amora` exits 0 with a single clean line (no hanging, no ANSI)
      const nonTtyEn = await runCli([], baseOpts);
      assert.equal(nonTtyEn.exitCode, 0);
      assert.ok(nonTtyEn.stdout.includes("Amora v1.0.0"));
      assert.ok(nonTtyEn.stdout.includes("interactive terminal"));

      // Auto-detects pt-BR from OS locale when settings language is auto
      const nonTtyPt = await runCli([], {
        ...baseOpts,
        env: { AMORA_DISABLE_UPDATE_CHECK: "1", PATH: "", LANG: "pt_BR.UTF-8" },
      });
      assert.equal(nonTtyPt.exitCode, 0);
      assert.ok(nonTtyPt.stdout.includes("terminal interativo"));

      // 2. ALL legacy flags are rejected cleanly (flagless TUI-only CLI)
      for (const legacyFlag of ["--help", "--version", "--doctor", "--update", "--uninstall", "--unknown"]) {
        const res = await runCli([legacyFlag], baseOpts);
        assert.equal(res.exitCode, 1);
        assert.ok(res.stderr.includes("no arguments"));
      }

      // 3. Doctor data service repairs corrupted adapter, restores missing launcher, prunes expired catalog & orphan worktree
      const globalPaths = getGlobalPaths(amoraHome);
      await fs.rm(path.join(fakeHome, ".claude", "commands", "amora.md"));
      await fs.mkdir(path.join(globalPaths.worktreesDir, "proj-abc", "sess-orphan"), { recursive: true });
      await fs.writeFile(globalPaths.manifestFile, '{"schema_version":"1.0","version":"1.0.0"}\n', "utf8");
      await fs.mkdir(path.join(globalPaths.runtimeDir, "dist", "src", "cli"), { recursive: true });
      await fs.writeFile(path.join(globalPaths.runtimeDir, "dist", "src", "cli", "index.js"), "// v1.0.0\n", "utf8");
      const oldL2 = path.join(tmp, "old-l2");
      await fs.mkdir(path.join(oldL2, "upstream"), { recursive: true });
      await fs.mkdir(path.join(oldL2, "references"), { recursive: true });
      await fs.mkdir(path.join(oldL2, "tests"), { recursive: true });
      await fs.writeFile(path.join(oldL2, "SKILL.md"), "# Old\n", "utf8");
      await fs.writeFile(path.join(oldL2, "manifest.json"), "{}\n", "utf8");
      await putCatalogSkill(globalPaths, "tech-expired", oldL2, {
        now: new Date("2025-01-01T00:00:00Z"),
      });

      const preflightForDoctor = await runPreflight(globalPaths, {
        currentVersion: "1.0.0",
        homeDir: fakeHome,
        platform: "darwin",
        skipSystemAppProbe: true,
        env: { AMORA_DISABLE_UPDATE_CHECK: "1", PATH: "" },
      });
      const doctor = await collectDoctorData(globalPaths, "1.0.0", preflightForDoctor, envCheckOptions, {
        homeDir: fakeHome,
        platform: "darwin",
      });
      assert.equal(doctor.healthy, true);
      assert.deepEqual(doctor.adaptersDiff.repaired, ["claude"]);
      assert.equal(doctor.orphanWorktreesPruned, 1);
      assert.equal(doctor.sessions.stale, 0);
      await assert.rejects(() => fs.stat(path.join(globalPaths.catalogLevel2Dir, "tech-expired")));
      if (process.platform !== "win32") {
        await fs.access(path.join(globalPaths.binDir, "amora"));
      }

      // Windows launcher repair emits `if not defined AMORA_HOME`
      const winAmoraHome = path.join(tmp, "win-amora-home");
      const winGlobal = getGlobalPaths(winAmoraHome);
      await fs.mkdir(path.join(winGlobal.runtimeDir, "dist", "src", "cli"), { recursive: true });
      await fs.writeFile(path.join(winGlobal.runtimeDir, "dist", "src", "cli", "index.js"), "// win\n", "utf8");
      await fs.writeFile(winGlobal.manifestFile, '{"schema_version":"1.0","version":"1.0.0"}\n', "utf8");
      const winPreflight = await runPreflight(winGlobal, {
        currentVersion: "1.0.0",
        homeDir: fakeHome,
        platform: "win32",
        skipSystemAppProbe: true,
        env: { AMORA_DISABLE_UPDATE_CHECK: "1", PATH: "" },
      });
      await collectDoctorData(
        winGlobal,
        "1.0.0",
        winPreflight,
        { platform: "win32", runner: createHealthyEnvRunner(), nodeVersionOverride: "26.15.1" },
        { homeDir: fakeHome, platform: "win32" },
      );
      const winCmd = await fs.readFile(path.join(winGlobal.binDir, "amora.cmd"), "utf8");
      assert.ok(winCmd.includes("if not defined AMORA_HOME set"));

      // 4. Update service MUST block while any open session exists
      const session = await createSession(globalPaths, {
        project_id: "proj-abc",
        project_root: projectRepo,
        command: "work",
        work_kind: "feature",
        label: "Active work",
        base_branch: "main",
      });

      const validArchiveBytes = await buildMockPosixReleaseTarGz(tmp, { includeAllDirs: true });
      const validArchiveSha = createHash("sha256").update(validArchiveBytes).digest("hex");
      const mockFetch: typeof fetch = async (input) => {
        await Promise.resolve();
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith("release-manifest.json")) {
          return new Response(
            JSON.stringify({
              version: "1.1.0",
              artifacts: {
                posix: { url: "https://example.test/amora-v1.1.0-posix.tar.gz", sha256: validArchiveSha },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(new Uint8Array(validArchiveBytes), { status: 200 });
      };

      const adapterOpts = {
        homeDir: fakeHome,
        env: { PATH: "" },
        platform: "darwin" as const,
        skipSystemAppProbe: true,
      };

      const blockedUpdate = await executeAmoraUpdate(globalPaths, {
        currentVersion: "1.0.0",
        env: { PATH: "" },
        fetchImpl: mockFetch,
        envCheckOptions,
        adapterOptions: adapterOpts,
      });
      assert.equal(blockedUpdate.status, "blocked_by_sessions");
      assert.equal(blockedUpdate.openSessions.length, 1);
      assert.equal(blockedUpdate.openSessions[0]?.command, "/amora-work");

      // Close session -> verify negative update guards (missing artifact, SHA mismatch, non-gzip, broken rollback)
      await destroySession(globalPaths, "proj-abc", session.session_id);

      const noArtifactRes = await executeAmoraUpdate(globalPaths, {
        currentVersion: "1.0.0",
        env: { PATH: "" },
        envCheckOptions,
        adapterOptions: adapterOpts,
        fetchImpl: async () => {
          await Promise.resolve();
          return new Response(JSON.stringify({ version: "1.1.0", artifacts: {} }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        },
      });
      assert.equal(noArtifactRes.status, "error");
      assert.ok(noArtifactRes.message.includes("missing a verified"));

      const badShaRes = await executeAmoraUpdate(globalPaths, {
        currentVersion: "1.0.0",
        env: { PATH: "" },
        envCheckOptions,
        adapterOptions: adapterOpts,
        fetchImpl: async (input) => {
          await Promise.resolve();
          const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
          if (url.endsWith("release-manifest.json")) {
            return new Response(
              JSON.stringify({
                version: "1.1.0",
                artifacts: { posix: { url: "https://example.test/bad.tar.gz", sha256: "0".repeat(64) } },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } },
            );
          }
          return new Response(new Uint8Array(validArchiveBytes), { status: 200 });
        },
      });
      assert.equal(badShaRes.status, "error");
      assert.ok(badShaRes.message.includes("SHA-256 verification failed"));

      const plainBytes = Buffer.from("not-a-gzip-archive", "utf8");
      const plainSha = createHash("sha256").update(plainBytes).digest("hex");
      const nonGzipRes = await executeAmoraUpdate(globalPaths, {
        currentVersion: "1.0.0",
        env: { PATH: "" },
        envCheckOptions,
        adapterOptions: adapterOpts,
        fetchImpl: async (input) => {
          await Promise.resolve();
          const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
          if (url.endsWith("release-manifest.json")) {
            return new Response(
              JSON.stringify({
                version: "1.1.0",
                artifacts: { posix: { url: "https://example.test/plain.tar.gz", sha256: plainSha } },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } },
            );
          }
          return new Response(new Uint8Array(plainBytes), { status: 200 });
        },
      });
      assert.equal(nonGzipRes.status, "error");
      assert.ok(nonGzipRes.message.includes("not a valid .tar.gz release archive"));

      const brokenArchiveBytes = await buildMockPosixReleaseTarGz(tmp, { includeAllDirs: false });
      const brokenArchiveSha = createHash("sha256").update(brokenArchiveBytes).digest("hex");
      const rolledBack = await executeAmoraUpdate(globalPaths, {
        currentVersion: "1.0.0",
        env: { PATH: "" },
        envCheckOptions,
        adapterOptions: adapterOpts,
        fetchImpl: async (input) => {
          await Promise.resolve();
          const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
          if (url.endsWith("release-manifest.json")) {
            return new Response(
              JSON.stringify({
                version: "1.1.0",
                artifacts: { posix: { url: "https://example.test/broken.tar.gz", sha256: brokenArchiveSha } },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } },
            );
          }
          return new Response(new Uint8Array(brokenArchiveBytes), { status: 200 });
        },
      });
      assert.equal(rolledBack.status, "error");
      assert.ok(rolledBack.message.includes("rolled back cleanly"));
      const intactRuntime = await fs.readFile(
        path.join(globalPaths.runtimeDir, "dist", "src", "cli", "index.js"),
        "utf8",
      );
      assert.ok(intactRuntime.includes("v1.0.0"));

      // Valid archive swaps atomically
      const okUpdate = await executeAmoraUpdate(globalPaths, {
        currentVersion: "1.0.0",
        env: { PATH: "" },
        envCheckOptions,
        adapterOptions: adapterOpts,
        fetchImpl: mockFetch,
      });
      assert.equal(okUpdate.status, "updated");
      assert.equal(okUpdate.targetVersion, "1.1.0");
      const swappedRuntime = await fs.readFile(
        path.join(globalPaths.runtimeDir, "dist", "src", "cli", "index.js"),
        "utf8",
      );
      assert.ok(swappedRuntime.includes("v1.1.0"));

      // 5. Uninstall removes ~/.amora/ & adapters, NEVER touching <repo>/.amora/
      await createSession(globalPaths, {
        project_id: "proj-abc",
        project_root: projectRepo,
        command: "work",
        work_kind: "fix",
        label: "Lingering fix",
        base_branch: "main",
      });
      const uninstall = await executeAmoraUninstall(globalPaths, {
        homeDir: fakeHome,
        platform: "darwin",
      });
      assert.equal(uninstall.openSessionsRemoved, 1);
      assert.deepEqual(uninstall.unlinkedAdapters, ["claude"]);
      await assert.rejects(() => fs.stat(amoraHome));
      await assert.rejects(() => fs.access(path.join(fakeHome, ".claude", "commands", "amora.md")));
      await fs.access(path.join(projectRepo, ".amora", "project.json"));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
