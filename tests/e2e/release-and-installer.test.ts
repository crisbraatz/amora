import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { describe, it } from "node:test";
import { promisify } from "node:util";
import { executeAmoraUninstall } from "../../src/cli/uninstall.js";
import { CANONICAL_COMMANDS } from "../../src/core/adapters/commands-catalog.js";
import { getGlobalPaths } from "../../src/core/paths.js";
import { getAmoraVersion } from "../../src/shared/version.js";

const execFileAsync = promisify(execFile);
const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");

function buildAugmentedPath(): string {
  const realHome = os.homedir();
  const extra = ["/opt/homebrew/bin", path.join(realHome, ".local", "bin")];
  const existing = (process.env["PATH"] ?? "").split(":").filter(Boolean);
  return [...new Set([path.dirname(process.execPath), ...existing, ...extra])].join(":");
}

await describe("E2E release packaging and real POSIX installer", async () => {
  await it("builds clean archives excluding dev-skills, installs via install.sh over HTTP, verifies CLI + 3 AIs, and uninstalls globally only", async () => {
    if (process.platform === "win32") {
      return;
    }

    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-e2e-"));
    let server: http.Server | undefined;

    try {
      const artifactsDir = path.join(tmp, "artifacts");
      const fakeHome = path.join(tmp, "fake-home");
      const amoraHome = path.join(tmp, "amora-home");
      const userRepo = path.join(tmp, "user-repo");
      const version = getAmoraVersion();

      // Simulate Claude Code, OpenAI Codex, and Google Antigravity in isolated HOME
      await fs.mkdir(path.join(fakeHome, ".local", "bin"), { recursive: true });
      await fs.mkdir(path.join(fakeHome, ".claude"), { recursive: true });
      await fs.writeFile(path.join(fakeHome, ".claude", "settings.json"), "{}\n", "utf8");
      await fs.mkdir(path.join(fakeHome, ".codex"), { recursive: true });
      await fs.writeFile(path.join(fakeHome, ".codex", "config.toml"), "model = 'auto'\n", "utf8");
      await fs.mkdir(path.join(fakeHome, ".gemini", "config"), { recursive: true });
      await fs.writeFile(path.join(fakeHome, ".gemini", "config", "config.json"), "{}\n", "utf8");

      // Also simulate a user project repository with .amora/ that --uninstall must NEVER touch
      await fs.mkdir(path.join(userRepo, ".amora"), { recursive: true });
      await fs.writeFile(path.join(userRepo, ".amora", "project.json"), '{"schema_version":"1.0"}\n', "utf8");

      // Start local static HTTP server for release artifacts
      server = http.createServer((req, res) => {
        const reqName = path.basename(req.url ?? "");
        const filePath = path.join(artifactsDir, reqName);
        fs.readFile(filePath)
          .then((buf) => {
            res.writeHead(200, {
              "Content-Type": reqName.endsWith(".json")
                ? "application/json"
                : "application/octet-stream",
            });
            res.end(buf);
          })
          .catch(() => {
            res.writeHead(404);
            res.end("Not found");
          });
      });

      await new Promise<void>((resolve) => {
        server?.listen(0, "127.0.0.1", () => {
          resolve();
        });
      });
      const address = server.address();
      assert.ok(address !== null && typeof address === "object");
      const baseUrl = `http://127.0.0.1:${String(address.port)}`;

      // 1. Build real release archives targeting our local HTTP server
      const augmentedPath = buildAugmentedPath();
      await execFileAsync(
        process.execPath,
        [
          path.join(REPO_ROOT, "scripts", "build-release.mjs"),
          "--out-dir",
          artifactsDir,
          "--base-url",
          baseUrl,
        ],
        {
          cwd: REPO_ROOT,
          env: { ...process.env, PATH: augmentedPath },
        },
      );

      const posixArchive = path.join(artifactsDir, `amora-v${version}-posix.tar.gz`);
      const windowsArchive = path.join(artifactsDir, `amora-v${version}-windows.zip`);
      const manifestPath = path.join(artifactsDir, "release-manifest.json");
      const checksumsPath = path.join(artifactsDir, "checksums.sha256");

      // Verify release-manifest.json and checksums.sha256 match actual archive SHA-256 digests
      const posixSha = createHash("sha256").update(await fs.readFile(posixArchive)).digest("hex");
      const winSha = createHash("sha256").update(await fs.readFile(windowsArchive)).digest("hex");
      const manifestJson = JSON.parse(await fs.readFile(manifestPath, "utf8")) as {
        schema_version: string;
        version: string;
        artifacts: {
          posix: { filename: string; url: string; sha256: string; bytes: number };
          windows: { filename: string; url: string; sha256: string; bytes: number };
        };
      };
      assert.equal(manifestJson.schema_version, "1.0");
      assert.equal(manifestJson.version, version);
      assert.equal(manifestJson.artifacts.posix.sha256, posixSha);
      assert.equal(manifestJson.artifacts.windows.sha256, winSha);
      assert.ok(manifestJson.artifacts.posix.bytes > 0);
      assert.ok(manifestJson.artifacts.windows.bytes > 0);
      assert.equal(manifestJson.artifacts.posix.url, `${baseUrl}/${manifestJson.artifacts.posix.filename}`);
      assert.equal(manifestJson.artifacts.windows.url, `${baseUrl}/${manifestJson.artifacts.windows.filename}`);

      const checksumsText = await fs.readFile(checksumsPath, "utf8");
      assert.ok(checksumsText.includes(`${posixSha}  ${manifestJson.artifacts.posix.filename}`));
      assert.ok(checksumsText.includes(`${winSha}  ${manifestJson.artifacts.windows.filename}`));

      // Verify archive contents exclude dev-skills/, tests/, .github/, node_modules/ and include exact runtime + L1 + commands + engine
      const { stdout: tarList } = await execFileAsync("tar", ["-tzf", posixArchive]);
      const tarEntries = tarList.split("\n").map((s) => s.replace(/^\.\//, "").trim()).filter(Boolean);
      assert.ok(!tarEntries.some((e) => e.startsWith("dev-skills/")));
      assert.ok(!tarEntries.some((e) => e.startsWith("tests/")));
      assert.ok(!tarEntries.some((e) => e.startsWith(".github/")));
      assert.ok(!tarEntries.some((e) => e.includes("node_modules/")));
      assert.ok(!tarEntries.some((e) => e.endsWith(".pyc") || e.includes("__pycache__")));
      assert.ok(tarEntries.includes("LICENSE"));
      assert.ok(tarEntries.includes("runtime/dist/src/cli/index.js"));
      assert.ok(tarEntries.includes("runtime/dist/src/core/index.js"));
      assert.ok(tarEntries.includes("engine/skill-architect/SKILL.md"));
      assert.ok(tarEntries.includes("engine/l3-index/l3_index.py"));
      assert.ok(tarEntries.includes("engine/protocols/three-act-delivery.md"));
      assert.ok(tarEntries.includes("skills/level-1/ui-craft-anti-slop/SKILL.md"));
      const tarCommandCount = tarEntries.filter((e) => /^commands\/amora.*\.md$/.test(e)).length;
      const tarL1Count = tarEntries.filter((e) => /^skills\/level-1\/[^/]+\/SKILL\.md$/.test(e)).length;
      assert.equal(tarCommandCount, CANONICAL_COMMANDS.length);
      assert.equal(tarL1Count, 17);

      const { stdout: zipList } = await execFileAsync("python3", [
        "-c",
        "import sys, zipfile; print('\\n'.join(zipfile.ZipFile(sys.argv[1]).namelist()))",
        windowsArchive,
      ]);
      const zipEntries = zipList.split("\n").map((s) => s.trim()).filter(Boolean);
      assert.ok(!zipEntries.some((e) => e.startsWith("dev-skills/")));
      assert.ok(!zipEntries.some((e) => e.startsWith("tests/")));
      assert.ok(!zipEntries.some((e) => e.startsWith(".github/")));
      assert.ok(!zipEntries.some((e) => e.includes("node_modules/")));
      assert.ok(zipEntries.includes("LICENSE"));
      assert.ok(zipEntries.includes("runtime/dist/src/cli/index.js"));
      assert.ok(zipEntries.includes("runtime/dist/src/core/index.js"));
      assert.ok(zipEntries.includes("skills/level-1/brand-identity/SKILL.md"));
      assert.equal(zipEntries.filter((e) => /^commands\/amora.*\.md$/.test(e)).length, CANONICAL_COMMANDS.length);
      assert.equal(zipEntries.filter((e) => /^skills\/level-1\/[^/]+\/SKILL\.md$/.test(e)).length, 17);

      // 2. Run REAL POSIX installer (installers/install.sh) against local HTTP server
      const installEnv: NodeJS.ProcessEnv = {
        ...process.env,
        HOME: fakeHome,
        SHELL: "/bin/zsh",
        AMORA_HOME: amoraHome,
        AMORA_RELEASE_BASE_URL: baseUrl,
        AMORA_DISABLE_UPDATE_CHECK: "1",
        PATH: augmentedPath,
      };
      const { stdout: installOut } = await execFileAsync(
        "sh",
        [path.join(REPO_ROOT, "installers", "install.sh")],
        { env: installEnv, timeout: 60_000 },
      );
      assert.ok(installOut.includes(`Amora v${version} installed to`));
      assert.ok(installOut.includes("SHA-256 verified."));
      assert.ok(installOut.includes("AI assistants:"));
      assert.ok(!installOut.includes("Amora Doctor"));

      // Verify shell profile PATH block was added idempotently and ~/.local/bin symlinks exist
      const zshrcFirst = await fs.readFile(path.join(fakeHome, ".zshrc"), "utf8");
      assert.ok(zshrcFirst.includes("# >>> amora initialize >>>"));
      assert.ok(zshrcFirst.includes(path.join(amoraHome, "bin")));
      await fs.lstat(path.join(fakeHome, ".local", "bin", "amora"));

      // Running install.sh a second time must not duplicate the PATH block
      await execFileAsync("sh", [path.join(REPO_ROOT, "installers", "install.sh")], {
        env: installEnv,
        timeout: 60_000,
      });
      const zshrcSecond = await fs.readFile(path.join(fakeHome, ".zshrc"), "utf8");
      assert.equal(zshrcSecond.split("# >>> amora initialize >>>").length - 1, 1);

      // 3. Execute installed bundled `amora` (zero node_modules!) and `amora-core` shims directly
      const amoraBin = path.join(amoraHome, "bin", "amora");
      const coreBin = path.join(amoraHome, "bin", "amora-core");

      // In non-TTY, `amora` exits 0 with a single clean localized message (bundled single-file Ink TUI loads cleanly without node_modules!)
      const { stdout: nonTtyOut } = await execFileAsync(amoraBin, [], {
        env: { ...installEnv, LANG: "en_US.UTF-8" },
      });
      assert.ok(nonTtyOut.includes(`Amora v${version}`));
      assert.ok(nonTtyOut.includes("interactive terminal"));

      // Any CLI flag must be rejected cleanly (flagless TUI-only CLI)
      await assert.rejects(
        () => execFileAsync(amoraBin, ["--doctor"], { env: { ...installEnv, LANG: "en_US.UTF-8" } }),
        /no arguments/,
      );

      const { stdout: coreOut } = await execFileAsync(coreBin, ["preflight"], { env: installEnv });
      const parsedPreflight = JSON.parse(coreOut) as { ok: boolean; data: { cli: { installed: boolean } } };
      assert.equal(parsedPreflight.ok, true);
      assert.equal(parsedPreflight.data.cli.installed, true);

      // Verify all 8 commands were linked into Claude, Codex, and Antigravity (0 internal skills exposed)
      const claudeCmds = (await fs.readdir(path.join(fakeHome, ".claude", "commands"))).sort();
      const codexSkills = (await fs.readdir(path.join(fakeHome, ".codex", "skills"))).sort();
      const agySkills = (await fs.readdir(path.join(fakeHome, ".gemini", "config", "skills"))).sort();
      assert.equal(claudeCmds.length, 8);
      assert.equal(claudeCmds.length, CANONICAL_COMMANDS.length);
      assert.equal(codexSkills.length, CANONICAL_COMMANDS.length);
      assert.equal(agySkills.length, CANONICAL_COMMANDS.length);
      assert.ok(!codexSkills.includes("skill-architect"));
      assert.ok(!codexSkills.includes("brand-identity"));
      assert.ok(!codexSkills.includes("security-engineering"));
      assert.ok(!agySkills.includes("skill-architect"));
      assert.ok(!agySkills.includes("brand-identity"));
      assert.ok(!agySkills.includes("security-engineering"));

      // 4. Execute global uninstall service -> global gone, PATH block & symlinks cleaned, project .amora/ untouched
      const uninstallRes = await executeAmoraUninstall(getGlobalPaths(amoraHome), {
        homeDir: fakeHome,
        platform: process.platform,
      });
      assert.equal(uninstallRes.unlinkedAdapters.length, 3);
      await assert.rejects(() => fs.stat(amoraHome));
      await assert.rejects(() => fs.lstat(path.join(fakeHome, ".local", "bin", "amora")));
      const zshrcAfter = await fs.readFile(path.join(fakeHome, ".zshrc"), "utf8");
      assert.ok(!zshrcAfter.includes("# >>> amora initialize >>>"));
      await assert.rejects(() => fs.access(path.join(fakeHome, ".claude", "commands", "amora.md")));
      await fs.access(path.join(userRepo, ".amora", "project.json"));
    } finally {
      if (server) {
        await new Promise<void>((resolve) => {
          server?.close(() => {
            resolve();
          });
        });
      }
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("runs end-to-end Cross-AI Resume (Claude -> Codex) with claim-once, wave gate, handoff <= 8KB, and zero-residue cleanup", async () => {
    if (process.platform === "win32") {
      return;
    }

    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-e2e-resume-"));
    try {
      const amoraHome = path.join(tmp, "amora-home");
      const repoDir = path.join(tmp, "demo-app");
      await fs.mkdir(repoDir, { recursive: true });
      await execFileAsync("git", ["init", "-b", "main"], { cwd: repoDir });
      await execFileAsync("git", ["config", "user.name", "Amora E2E"], { cwd: repoDir });
      await execFileAsync("git", ["config", "user.email", "e2e@amora.local"], { cwd: repoDir });
      await fs.writeFile(path.join(repoDir, "README.md"), "# Demo App\n", "utf8");
      await execFileAsync("git", ["add", "README.md"], { cwd: repoDir });
      await execFileAsync("git", ["commit", "-m", "chore: init"], { cwd: repoDir });

      const coreEntry = path.join(REPO_ROOT, "dist", "src", "core", "index.js");
      const runCore = async (args: string[]): Promise<Record<string, unknown>> => {
        const { stdout } = await execFileAsync(process.execPath, [coreEntry, ...args, "--amora-home", amoraHome], {
          env: { ...process.env, AMORA_DISABLE_UPDATE_CHECK: "1" },
        });
        const parsed = JSON.parse(stdout) as { ok: boolean; data: Record<string, unknown> };
        assert.equal(parsed.ok, true, stdout);
        return parsed.data;
      };

      // 1. Claude starts project registration, session, worktree, and 2-wave plan
      const proj = await runCore(["project", "register", "--repo", repoDir, "--name", "Demo App"]);
      const projectId = String(proj["project_id"]);
      const sess = await runCore([
        "session",
        "create",
        "--project-id",
        projectId,
        "--repo",
        repoDir,
        "--command",
        "work",
        "--work-kind",
        "feature",
        "--label",
        "Add health endpoint",
        "--base-branch",
        "main",
        "--harness",
        "claude",
      ]);
      const sessionId = String(sess["session_id"]);

      const wt = await runCore([
        "worktree",
        "create",
        "--repo",
        repoDir,
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--feature-branch",
        "feat/health-endpoint",
        "--base-branch",
        "main",
      ]);
      const worktreePath = String(wt["worktree_path"]);

      await runCore([
        "session",
        "transition",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--state",
        "PLAN_DRAFT",
        "--feature-branch",
        "feat/health-endpoint",
        "--worktree",
        worktreePath,
      ]);
      await runCore([
        "session",
        "plan",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--json",
        JSON.stringify({
          summary: "Add health endpoint in two waves",
          tasks: [
            {
              id: "t1",
              title: "Add health module",
              wave: 1,
              scope_files: ["health.txt"],
              skills_needed: [],
              depends_on: [],
              acceptance_criteria: [
                { id: "ac1", given: "clean tree", when: "created", then: "health.txt exists", verdict: "pending" },
              ],
              status: "pending",
            },
            {
              id: "t2",
              title: "Add health test",
              wave: 2,
              scope_files: ["health.test.txt"],
              skills_needed: [],
              depends_on: ["t1"],
              acceptance_criteria: [
                { id: "ac2", given: "health.txt exists", when: "tested", then: "passes", verdict: "pending" },
              ],
              status: "pending",
            },
          ],
        }),
      ]);
      await runCore([
        "session",
        "transition",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--state",
        "PLAN_APPROVED",
      ]);
      await runCore([
        "session",
        "transition",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--state",
        "EXECUTING",
      ]);

      // Claude finishes Wave 1 then abruptly hits usage limit (claim still active!)
      await fs.writeFile(path.join(worktreePath, "health.txt"), "status=ok\n", "utf8");
      await execFileAsync("git", ["add", "health.txt"], { cwd: worktreePath });
      await execFileAsync("git", ["commit", "-m", "feat: add health module"], { cwd: worktreePath });
      await runCore([
        "session",
        "task-update",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--task-id",
        "t1",
        "--status",
        "verified",
        "--criteria-json",
        JSON.stringify({ ac1: { verdict: "verified", evidence: "health.txt committed" } }),
      ]);
      await runCore([
        "session",
        "checkpoint",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--summary",
        "Wave 1 done; paused before Wave 2",
      ]);

      // 2. Codex attempts resume -> blocked without --force, succeeds with --force
      const blockedClaim = await runCore([
        "session",
        "claim",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--harness",
        "codex",
      ]);
      assert.equal(blockedClaim["ok"], false);

      const forcedClaim = await runCore([
        "session",
        "claim",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--harness",
        "codex",
        "--force",
      ]);
      assert.equal(forcedClaim["ok"], true);
      assert.equal(forcedClaim["forced_takeover"], true);

      // Read handoff.md (<= 8 KB) and confirm Wave 2 is now ready
      const handoff = await runCore([
        "session",
        "handoff",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
      ]);
      const handoffMd = String(handoff["content"]);
      assert.ok(Buffer.byteLength(handoffMd, "utf8") <= 8192);
      assert.ok(handoffMd.includes("Wave 1 done; paused before Wave 2"));

      const readyW2 = await runCore([
        "session",
        "ready-tasks",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--wave",
        "2",
      ]);
      assert.equal((readyW2["tasks"] as unknown[]).length, 1);

      // 3. Codex completes Wave 2, verifies, merges to main, and destroys ephemeral state cleanly
      await fs.writeFile(path.join(worktreePath, "health.test.txt"), "pass\n", "utf8");
      await execFileAsync("git", ["add", "health.test.txt"], { cwd: worktreePath });
      await execFileAsync("git", ["commit", "-m", "test: verify health module"], { cwd: worktreePath });
      await runCore([
        "session",
        "task-update",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--task-id",
        "t2",
        "--status",
        "verified",
        "--criteria-json",
        JSON.stringify({ ac2: { verdict: "verified", evidence: "test passed" } }),
      ]);
      await runCore([
        "session",
        "transition",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--state",
        "VERIFYING",
      ]);
      await runCore([
        "session",
        "transition",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--state",
        "L3_SYNC",
      ]);
      await runCore([
        "worktree",
        "finish",
        "--repo",
        repoDir,
        "--worktree",
        worktreePath,
        "--feature-branch",
        "feat/health-endpoint",
        "--base-branch",
        "main",
        "--strategy",
        "merge_to_base",
      ]);
      await runCore([
        "session",
        "destroy",
        "--project-id",
        projectId,
        "--session-id",
        sessionId,
        "--remove-worktree",
      ]);

      // Confirm committed files landed on main and ZERO ephemeral session/worktree residue remains
      await fs.access(path.join(repoDir, "health.txt"));
      await fs.access(path.join(repoDir, "health.test.txt"));
      const openAfter = (await runCore(["session", "list"])) as unknown as unknown[];
      assert.equal(Array.isArray(openAfter) ? openAfter.length : 0, 0);
      await assert.rejects(() => fs.stat(worktreePath));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
