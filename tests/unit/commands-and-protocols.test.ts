import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { CANONICAL_COMMANDS } from "../../src/core/adapters/commands-catalog.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");
const COMMANDS_DIR = path.join(REPO_ROOT, "content", "commands");
const PROTOCOLS_DIR = path.join(REPO_ROOT, "content", "engine", "protocols");

const FORBIDDEN_MODEL_VERSION_RE = /\b(?:claude|opus|sonnet|haiku|gpt|gemini|o[134])[-_\s]?\d+(?:\.\d+)?\b/i;
const FORBIDDEN_FORGE_RE = /\b(?:github\s+actions|azure\s+devops|gitlab\s+ci|kubernetes|gh\s+pr\s+create)\b/i;
const FORBIDDEN_USER_QUOTE_JARGON_RE =
  /\b(L1|L2|L3|born-green|allowlist|worktree|skill-architect|brand-identity|amora-core|feature_branch|merge_to_base|Act\s+[123])\b|\.amora\//i;

await describe("canonical 8 /amora* commands and internal protocols", async () => {
  await it("maintains exact 8-command parity with CANONICAL_COMMANDS and zero leaked jargon in user quotes", async () => {
    assert.equal(CANONICAL_COMMANDS.length, 8);
    const files = (await fs.readdir(COMMANDS_DIR)).filter((f) => f.endsWith(".md")).sort();
    const expected = CANONICAL_COMMANDS.map((c) => `${c.id}.md`).sort();
    assert.deepEqual(files, expected);

    // Ensure every legacy command file was completely deleted
    for (const legacy of [
      "amora-project-new.md",
      "amora-project-onboard.md",
      "amora-project-audit.md",
      "amora-project-task.md",
      "amora-project-update-skills.md",
      "amora-feature-add.md",
      "amora-feature-change.md",
      "amora-feature-remove.md",
      "amora-fix.md",
      "amora-session-resume.md",
      "amora-session-cancel.md",
    ]) {
      assert.equal(files.includes(legacy), false, `Obsolete command file still exists: ${legacy}`);
    }

    for (const file of files) {
      const content = await fs.readFile(path.join(COMMANDS_DIR, file), "utf8");
      assert.ok(content.includes("amora-core preflight"), `${file} missing preflight`);
      assert.ok(content.includes("## Scope Boundary"), `${file} missing Scope Boundary`);
      assert.ok(
        content.toLowerCase().includes("auto-dispatch"),
        `${file} missing explicit zero auto-dispatch guardrail`,
      );
      assert.equal(FORBIDDEN_MODEL_VERSION_RE.test(content), false, `${file} leaked model version`);
      assert.equal(FORBIDDEN_FORGE_RE.test(content), false, `${file} leaked forge reference`);

      // User-facing literal quote blocks must NEVER leak internal Amora terms
      for (const [idx, line] of content.split(/\r?\n/).entries()) {
        if (line.startsWith(">")) {
          assert.equal(
            FORBIDDEN_USER_QUOTE_JARGON_RE.test(line),
            false,
            `${file}:${String(idx + 1)} leaked internal term in user-facing block: ${line}`,
          );
        }
      }
    }
  });

  await it("ships all three model- and forge-agnostic engine protocols", async () => {
    const files = (await fs.readdir(PROTOCOLS_DIR)).filter((f) => f.endsWith(".md")).sort();
    assert.deepEqual(files, ["core-invariants.md", "l2-curation.md", "three-act-delivery.md"]);

    for (const file of files) {
      const content = await fs.readFile(path.join(PROTOCOLS_DIR, file), "utf8");
      assert.ok(content.length > 500, `${file} unexpectedly short`);
      assert.equal(FORBIDDEN_MODEL_VERSION_RE.test(content), false, `${file} leaked model version`);
      assert.equal(FORBIDDEN_FORGE_RE.test(content), false, `${file} leaked forge reference`);
      assert.equal(content.includes("tier resolve"), false, `${file} still references removed tier resolve`);
    }
  });

  await it("enforces all roteiro UX invariants across protocols and the 8 commands", async () => {
    const core = await fs.readFile(path.join(PROTOCOLS_DIR, "core-invariants.md"), "utf8");
    assert.ok(core.includes("Three-Step Adaptive First-Run Onboarding"));
    assert.ok(core.includes("detected_os_locale"));
    assert.ok(core.includes("non_developer"));
    assert.ok(core.includes("question_style"));
    assert.ok(core.includes("no_new_warnings"));

    const l2 = await fs.readFile(path.join(PROTOCOLS_DIR, "l2-curation.md"), "utf8");
    assert.ok(l2.includes("~/.amora/engine/skill-architect/SKILL.md"));
    assert.ok(l2.includes("AS IS"));
    assert.ok(l2.includes("Skills First"));
    assert.ok(l2.includes("MUST NEVER bypass the approval gate"));
    assert.ok(l2.includes("project remove-l2"));

    for (const cmd of CANONICAL_COMMANDS) {
      assert.equal(/\bLevel\s+[123]\b/i.test(cmd.summary), false, `Jargon in ${cmd.id}: ${cmd.summary}`);
      assert.equal(cmd.summary.includes(".amora/"), false, `Internal path in ${cmd.id}: ${cmd.summary}`);
      assert.equal(cmd.summary.includes("skill-architect"), false, `Internal engine name in ${cmd.id}: ${cmd.summary}`);
      assert.equal(cmd.summary.toLowerCase().includes("models"), false, `Removed models ref in ${cmd.id}`);
    }

    // Windows installer must write manifest.json without UTF-8 BOM (PS 5.1 safety)
    const ps1 = await fs.readFile(path.join(REPO_ROOT, "installers", "install.ps1"), "utf8");
    assert.ok(ps1.includes("System.Text.UTF8Encoding($false)"), "install.ps1 must write BOM-less UTF-8 manifest.json");

    // Verify specific roteiro requirements per command
    const amoraMd = await fs.readFile(path.join(COMMANDS_DIR, "amora.md"), "utf8");
    assert.ok(amoraMd.includes("fixes_high"));
    assert.ok(amoraMd.includes("never mention skills"));
    assert.ok(amoraMd.includes("project recent --limit 5"));

    const configMd = await fs.readFile(path.join(COMMANDS_DIR, "amora-config.md"), "utf8");
    assert.ok(configMd.includes("Question style"));
    assert.ok(configMd.includes("4 combinations"));
    assert.ok(configMd.includes("settings reset"));

    const projectMd = await fs.readFile(path.join(COMMANDS_DIR, "amora-project.md"), "utf8");
    assert.ok(projectMd.includes("project inspect"));
    assert.ok(projectMd.includes("--include-brand-identity"));
    assert.ok(projectMd.includes("Stage A1.5"));
    assert.ok(projectMd.includes("Stage B2.5"));
    assert.ok(projectMd.includes("no_new_warnings"));
    assert.ok(projectMd.includes("GitHub") && projectMd.includes("GitLab"));
    assert.ok(projectMd.includes("l2-curation.md"));
    assert.ok(projectMd.includes("amora-core security ensure"));
    assert.ok(projectMd.includes("amora-core security detect"));

    const backlogMd = await fs.readFile(path.join(COMMANDS_DIR, "amora-backlog.md"), "utf8");
    assert.ok(backlogMd.includes("Criticality ONLY on `fix`"));
    assert.ok(backlogMd.includes("backlog recent --limit 5"));
    assert.ok(backlogMd.includes("backlog update"));
    assert.ok(backlogMd.includes("Execute"));

    const workMd = await fs.readFile(path.join(COMMANDS_DIR, "amora-work.md"), "utf8");
    assert.ok(workMd.includes("NEVER creates backlog items"));
    assert.ok(workMd.includes("NEVER performs general dependency bumps"));
    assert.ok(workMd.includes("project remove-l2"));
    assert.ok(workMd.includes("5 most recent documented features"));
    assert.ok(workMd.includes("backlog_counts.features > 0"));
    assert.ok(workMd.includes("Safe UI-review default"));
    assert.ok(workMd.includes("NEVER commit before user approval"));

    const sessionMd = await fs.readFile(path.join(COMMANDS_DIR, "amora-session.md"), "utf8");
    assert.ok(sessionMd.includes("NEVER display raw session IDs"));
    assert.ok(sessionMd.includes("EXACTLY 2 Options"));

    const updateMd = await fs.readFile(path.join(COMMANDS_DIR, "amora-update.md"), "utf8");
    assert.ok(updateMd.includes("project record-update"));
    assert.ok(updateMd.includes("Mandatory technical reference refresh"));
    assert.ok(updateMd.includes("Automatic local SDK/runtime provisioning"));
    assert.ok(updateMd.includes("amora-core security run"));

    const auditMd = await fs.readFile(path.join(COMMANDS_DIR, "amora-audit.md"), "utf8");
    assert.ok(auditMd.includes("ONLY `fix` or `task` — NEVER `feature`"));
    assert.ok(auditMd.includes("update_older_than_7_days"));
    assert.ok(auditMd.includes("Identical flow once a project is selected"));
    assert.ok(auditMd.includes("amora-core security ensure"));
    assert.ok(auditMd.includes("amora-core security run"));

    const threeActMd = await fs.readFile(path.join(PROTOCOLS_DIR, "three-act-delivery.md"), "utf8");
    assert.ok(threeActMd.includes("amora-core security ensure"));
    assert.ok(threeActMd.includes("amora-core security run"));
    assert.ok(threeActMd.includes("NEVER silently default to `none`"));
    assert.ok(threeActMd.includes("NEVER run `git commit` before the user approves"));
  });
});
