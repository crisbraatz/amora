import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { CANONICAL_COMMANDS } from "../../src/core/adapters/commands-catalog.js";
import {
  loadAdaptersRegistry,
  reconcileAdapters,
  unlinkAllAdapters,
} from "../../src/core/adapters/linker.js";
import { detectAllAdapters } from "../../src/core/adapters/providers.js";
import { getGlobalPaths } from "../../src/core/paths.js";

async function touchFile(filePath: string, content = "user-config\n"): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, "utf8");
}

await describe("cross-AI adapters (all 9 providers) in isolated HOME", async () => {
  await it("links exclusively the 8 /amora* entrypoints, repairs corruption, adds newly installed AIs, and cleans up uninstalled AIs", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-adapters-9-"));
    try {
      const amoraHome = path.join(tmp, "amora-home");
      const fakeHome = path.join(tmp, "fake-home");
      const fakeBin = path.join(tmp, "fake-bin");
      await fs.mkdir(fakeBin, { recursive: true });
      const globalPaths = getGlobalPaths(amoraHome);

      // Simulate 8 installed AIs initially (leave 'roo' absent to test dynamic discovery later)
      await touchFile(path.join(fakeHome, ".claude", "settings.json"), "{}");
      await touchFile(path.join(fakeHome, ".claude", "skills", "user-skill", "SKILL.md"), "# User Skill\n");
      await touchFile(path.join(fakeHome, ".codex", "config.toml"), "model = 'x'\n");
      await touchFile(path.join(fakeHome, ".gemini", "config", "config.json"), "{}");
      await touchFile(path.join(fakeHome, ".cursor", "settings.json"), "{}");
      await touchFile(path.join(fakeHome, ".codeium", "windsurf", "settings.json"), "{}");
      await touchFile(path.join(fakeHome, ".config", "opencode", "opencode.json"), "{}");
      await touchFile(path.join(fakeHome, ".copilot", "config.json"), "{}");
      await touchFile(path.join(fakeHome, ".cline", "settings.json"), "{}");

      const opts = {
        homeDir: fakeHome,
        env: { PATH: fakeBin },
        platform: "darwin" as const,
        skipSystemAppProbe: true,
      };

      const first = await reconcileAdapters(globalPaths, opts);
      assert.equal(first.added.length, 8);
      assert.equal(first.repaired.length, 0);
      assert.equal(first.removed.length, 0);

      const registry = await loadAdaptersRegistry(globalPaths);
      assert.equal(registry.adapters.length, 8);
      for (const entry of registry.adapters) {
        assert.equal(entry.files.length, CANONICAL_COMMANDS.length);
        // Zero internal skills (L1/L2/L3/skill-architect) may ever be registered
        for (const file of entry.files) {
          assert.ok(file.command_id.startsWith("amora"));
          assert.ok(!file.path.includes("level-1"));
          assert.ok(!file.path.includes("skill-architect"));
        }
      }

      // Antigravity & Copilot skill-entrypoint format must include YAML frontmatter
      const agyEntrypoint = await fs.readFile(
        path.join(fakeHome, ".gemini", "config", "skills", "amora-project", "SKILL.md"),
        "utf8",
      );
      assert.ok(agyEntrypoint.startsWith("---\nname: amora-project\n"));

      const copilotEntrypoint = await fs.readFile(
        path.join(fakeHome, ".copilot", "skills", "amora-work", "SKILL.md"),
        "utf8",
      );
      assert.ok(copilotEntrypoint.startsWith("---\nname: amora-work\n"));

      // Second pass is 100% healthy and idempotent
      const second = await reconcileAdapters(globalPaths, opts);
      assert.equal(second.healthy.length, 8);
      assert.equal(second.repaired.length, 0);

      // Corrupt Claude (delete one file) + Antigravity (tamper one file), install Roo, uninstall Codex
      await fs.rm(path.join(fakeHome, ".claude", "commands", "amora-work.md"));
      await fs.writeFile(
        path.join(fakeHome, ".gemini", "config", "skills", "amora", "SKILL.md"),
        "CORRUPTED",
        "utf8",
      );
      await touchFile(path.join(fakeHome, ".roo", "settings.json"), "{}");
      await fs.rm(path.join(fakeHome, ".codex", "config.toml"));

      const third = await reconcileAdapters(globalPaths, opts);
      assert.deepEqual(third.added, ["roo"]);
      assert.ok(third.repaired.includes("claude"));
      assert.ok(third.repaired.includes("antigravity"));
      assert.deepEqual(third.removed, ["codex"]);

      // Confirm Codex Amora prompts were cleaned up
      await assert.rejects(() => fs.access(path.join(fakeHome, ".codex", "prompts", "amora.md")));
      // Confirm Claude user-owned files were NEVER touched
      await fs.access(path.join(fakeHome, ".claude", "skills", "user-skill", "SKILL.md"));
      // Confirm repaired files are restored
      await fs.access(path.join(fakeHome, ".claude", "commands", "amora-work.md"));
      const restoredAgy = await fs.readFile(
        path.join(fakeHome, ".gemini", "config", "skills", "amora", "SKILL.md"),
        "utf8",
      );
      assert.ok(restoredAgy.startsWith("---\nname: amora\n"));

      // Missing commandsSourceDir must NOT overwrite healthy linked files with stubs
      const missingSrcReconcile = await reconcileAdapters(globalPaths, {
        ...opts,
        commandsSourceDir: path.join(tmp, "does-not-exist"),
      });
      assert.ok(missingSrcReconcile.healthy.includes("claude"));
      const intactClaudeCmd = await fs.readFile(
        path.join(fakeHome, ".claude", "commands", "amora.md"),
        "utf8",
      );
      assert.ok(intactClaudeCmd.includes("amora-core preflight"));

      // Obsolete command entries recorded from an older version must be removed on reconcile
      const legacyCmdPath = path.join(fakeHome, ".claude", "commands", "amora-legacy-removed.md");
      await fs.writeFile(legacyCmdPath, "# obsolete\n", "utf8");
      const currentReg = await loadAdaptersRegistry(globalPaths);
      const patchedAdapters = currentReg.adapters.map((adapter) =>
        adapter.id === "claude"
          ? {
              ...adapter,
              files: [
                ...adapter.files,
                {
                  command_id: "amora-legacy-removed",
                  path: legacyCmdPath,
                  sha256: "0".repeat(64),
                },
              ],
            }
          : adapter,
      );
      await fs.writeFile(
        globalPaths.adaptersFile,
        `${JSON.stringify({ ...currentReg, adapters: patchedAdapters }, null, 2)}\n`,
        "utf8",
      );
      const cleaned = await reconcileAdapters(globalPaths, opts);
      assert.ok(cleaned.repaired.includes("claude"));
      await assert.rejects(() => fs.access(legacyCmdPath));

      // Windows case-insensitive Path env lookup must detect binaries under `Path`
      const winBin = path.join(tmp, "win-bin");
      await fs.mkdir(winBin, { recursive: true });
      await fs.writeFile(path.join(winBin, "claude.cmd"), "@echo off\n", "utf8");
      const winDetected = await detectAllAdapters({
        homeDir: path.join(tmp, "empty-win-home"),
        platform: "win32",
        env: { Path: winBin },
        skipSystemAppProbe: true,
      });
      assert.ok(winDetected.some((d) => d.id === "claude" && d.installed));

      // Dual-signal uninstall detection: AI installed via binary + config unlinks when binary is removed
      const binOnlyHome = path.join(tmp, "dual-signal-home");
      const binOnlyBin = path.join(tmp, "dual-signal-bin");
      const binOnlyAmora = path.join(tmp, "dual-signal-amora");
      await fs.mkdir(binOnlyBin, { recursive: true });
      await touchFile(path.join(binOnlyHome, ".claude", "settings.json"), "{}");
      const fakeClaudeBin = path.join(
        binOnlyBin,
        process.platform === "win32" ? "claude.cmd" : "claude",
      );
      await touchFile(
        fakeClaudeBin,
        process.platform === "win32" ? "@echo off\r\necho ok\r\n" : "#!/bin/sh\necho ok\n",
      );
      if (process.platform !== "win32") {
        await fs.chmod(fakeClaudeBin, 0o755);
      }
      // Also verify IDE extension detection for GitHub Copilot
      await fs.mkdir(path.join(binOnlyHome, ".vscode", "extensions", "github.copilot-1.2.3"), {
        recursive: true,
      });

      const dualOpts = {
        homeDir: binOnlyHome,
        env: { PATH: binOnlyBin },
        platform: process.platform,
        skipSystemAppProbe: true,
      };
      const dualGlobal = getGlobalPaths(binOnlyAmora);
      const dualAdd = await reconcileAdapters(dualGlobal, dualOpts);
      assert.ok(dualAdd.added.includes("claude"));
      assert.ok(dualAdd.added.includes("copilot"));

      // Uninstall claude binary while leaving leftover ~/.claude/settings.json behind -> must unlink claude
      await fs.rm(fakeClaudeBin);
      const dualUninstall = await reconcileAdapters(dualGlobal, dualOpts);
      assert.deepEqual(dualUninstall.removed, ["claude"]);
      await assert.rejects(() => fs.access(path.join(binOnlyHome, ".claude", "commands", "amora.md")));
      await fs.access(path.join(binOnlyHome, ".claude", "settings.json"));

      // Unlink all removes ONLY Amora-managed files and preserves user configs
      const unlinked = await unlinkAllAdapters(globalPaths);
      assert.equal(unlinked.length, 8);
      await fs.access(path.join(fakeHome, ".claude", "settings.json"));
      await fs.access(path.join(fakeHome, ".claude", "skills", "user-skill", "SKILL.md"));
      await assert.rejects(() => fs.access(path.join(fakeHome, ".claude", "commands", "amora.md")));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
