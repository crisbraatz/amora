import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  createBacklogItem,
  deleteBacklogItem,
  getBacklogCounts,
  listAllBacklogItems,
  listBacklogItems,
  listRecentGlobalBacklog,
  updateBacklogItem,
} from "../../src/core/backlog/store.js";
import {
  getFreshCatalogSkill,
  mirrorCatalogSkillToProject,
  putCatalogSkill,
  removeProjectLevel2Skill,
} from "../../src/core/catalog/store.js";
import { validateProjectAmoraPurity } from "../../src/core/catalog/validator.js";
import {
  ensureL3IndexFresh,
  searchL3Domain,
} from "../../src/core/context/l3-index-bridge.js";
import { resolveContextBundle } from "../../src/core/context/resolver.js";
import { execGit } from "../../src/core/git/exec.js";
import {
  createSessionWorktree,
  finishWorktree,
  syncWorktreeWithBase,
} from "../../src/core/git/worktree.js";
import { dispatchCoreCommand } from "../../src/core/index.js";
import { getGlobalPaths, getProjectPaths, getSessionDir } from "../../src/core/paths.js";
import { runPreflight } from "../../src/core/preflight.js";
import {
  getProjectStatusSummary,
  listRecentProjects,
  reconcileProjects,
  recordProjectDependencyUpdate,
  registerOrResolveProject,
} from "../../src/core/projects.js";
import { reconcileSessionsAndWorktrees } from "../../src/core/session/reconcile.js";
import {
  claimSession,
  createSession,
  destroySession,
  listOpenSessions,
  releaseSessionClaim,
  saveSessionPlan,
  transitionSession,
} from "../../src/core/session/store.js";

async function initTempGitRepo(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
  await execGit(dir, ["init", "-b", "main"]);
  await execGit(dir, ["config", "user.name", "Amora Test"]);
  await execGit(dir, ["config", "user.email", "test@amora.local"]);
  await fs.writeFile(path.join(dir, "README.md"), "# Demo Repo\n", "utf8");
  await execGit(dir, ["add", "README.md"]);
  await execGit(dir, ["commit", "-m", "chore: initial commit"]);
}

await describe("amora-core integration", async () => {
  await it("runs parallel Git worktrees, claim-once handoff, conflict-safe rebase, and ephemeral cleanup", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-int-wt-"));
    try {
      const amoraHome = path.join(tmp, "amora-home");
      const repoDir = path.join(tmp, "repo");
      await initTempGitRepo(repoDir);

      const globalPaths = getGlobalPaths(amoraHome);
      const project = await registerOrResolveProject(globalPaths, repoDir, "Demo");

      // Create two concurrent isolated sessions & worktrees on the same repo
      const s1 = await createSession(globalPaths, {
        project_id: project.project_id,
        project_root: project.repo_root,
        command: "work",
        work_kind: "feature",
        title: "Feature One",
        label: "Feature One",
        base_branch: "main",
        owner_harness: "claude",
      });
      const wt1 = await createSessionWorktree(
        globalPaths,
        project.repo_root,
        project.project_id,
        s1.session_id,
        "feat/feature-one",
        "main",
      );
      await transitionSession(globalPaths, project.project_id, s1.session_id, "PLAN_DRAFT", {
        feature_branch: wt1.feature_branch,
        worktree_path: wt1.worktree_path,
        summary: "Drafted plan for feature one",
      });

      const s2 = await createSession(globalPaths, {
        project_id: project.project_id,
        project_root: project.repo_root,
        command: "work",
        work_kind: "fix",
        title: "Hotfix Two",
        label: "Hotfix Two",
        base_branch: "main",
        owner_harness: "codex",
      });
      const wt2 = await createSessionWorktree(
        globalPaths,
        project.repo_root,
        project.project_id,
        s2.session_id,
        "fix/hotfix-two",
        "main",
      );
      await transitionSession(globalPaths, project.project_id, s2.session_id, "EXECUTING", {
        feature_branch: wt2.feature_branch,
        worktree_path: wt2.worktree_path,
      });

      assert.equal((await listOpenSessions(globalPaths)).length, 2);

      // Claim-once lock blocks ANY concurrent claim (including same harness) unless force=true or released
      const blockedSame = await claimSession(globalPaths, project.project_id, s1.session_id, "claude", false);
      assert.equal(blockedSame.ok, false);
      const blockedOther = await claimSession(globalPaths, project.project_id, s1.session_id, "codex", false);
      assert.equal(blockedOther.ok, false);

      await releaseSessionClaim(globalPaths, project.project_id, s1.session_id, "Quota exhausted on Claude");
      const resumed = await claimSession(globalPaths, project.project_id, s1.session_id, "codex", false);
      assert.equal(resumed.ok, true);
      assert.equal(resumed.session.claim.owner_harness, "codex");
      assert.equal(resumed.session.state, "PLAN_DRAFT");

      // Pausing and resuming restores claim.status back to active
      await transitionSession(globalPaths, project.project_id, s1.session_id, "PAUSED", {
        summary: "User paused briefly",
      });
      const unpaused = await transitionSession(globalPaths, project.project_id, s1.session_id, "PLAN_DRAFT");
      assert.equal(unpaused.claim.status, "active");

      // Test VERIFYING gate + wave-to-wave gate:
      // 1) Cannot mark wave 2 task in_progress/verified before wave 1 is verified
      // 2) Cannot advance to UI_REVIEW / L3_SYNC / COMPLETED while unverified tasks remain
      await saveSessionPlan(globalPaths, project.project_id, s1.session_id, "Add feature1.txt", [
        {
          id: "t1",
          title: "Create feature1.txt",
          wave: 1,
          scope_files: ["feature1.txt"],
          skills_needed: [],
          depends_on: [],
          acceptance_criteria: [
            { id: "ac1", given: "clean repo", when: "created", then: "file exists", verdict: "pending" },
          ],
          status: "pending",
        },
        {
          id: "t2",
          title: "Verify feature1.txt",
          wave: 2,
          scope_files: ["feature1.test.txt"],
          skills_needed: [],
          depends_on: ["t1"],
          acceptance_criteria: [
            { id: "ac2", given: "feature1 exists", when: "checked", then: "valid", verdict: "pending" },
          ],
          status: "pending",
        },
      ]);
      await transitionSession(globalPaths, project.project_id, s1.session_id, "PLAN_APPROVED", {
        ui_review_mode: "snapshots",
      });
      await transitionSession(globalPaths, project.project_id, s1.session_id, "EXECUTING");

      // Wave 2 must be blocked before Wave 1 is verified
      const readyWave2Before = (await dispatchCoreCommand([
        "session",
        "ready-tasks",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        s1.session_id,
        "--wave",
        "2",
      ])) as { tasks: unknown[] };
      assert.equal(readyWave2Before.tasks.length, 0);

      await assert.rejects(
        () =>
          dispatchCoreCommand([
            "session",
            "task-update",
            "--amora-home",
            amoraHome,
            "--project-id",
            project.project_id,
            "--session-id",
            s1.session_id,
            "--task-id",
            "t2",
            "--status",
            "in_progress",
          ]),
        /Wave gate blocked/,
      );

      await transitionSession(globalPaths, project.project_id, s1.session_id, "VERIFYING");
      await assert.rejects(
        () => transitionSession(globalPaths, project.project_id, s1.session_id, "UI_REVIEW"),
        /unverified tasks or acceptance criteria/,
      );
      await assert.rejects(
        () => transitionSession(globalPaths, project.project_id, s1.session_id, "L3_SYNC"),
        /unverified tasks or acceptance criteria/,
      );

      // Mark Wave 1 then Wave 2 verified via amora-core CLI and confirm VERIFYING -> UI_REVIEW -> L3_SYNC succeeds
      const updatedPlan = (await dispatchCoreCommand([
        "session",
        "task-update",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        s1.session_id,
        "--task-id",
        "t1",
        "--status",
        "verified",
        "--criteria-json",
        JSON.stringify({ ac1: { verdict: "verified", evidence: "file exists" } }),
      ])) as { tasks: { status: string }[] };
      assert.equal(updatedPlan.tasks[0]?.status, "verified");

      const readyWave2After = (await dispatchCoreCommand([
        "session",
        "ready-tasks",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        s1.session_id,
        "--wave",
        "2",
      ])) as { tasks: { id: string }[] };
      assert.equal(readyWave2After.tasks.length, 1);
      assert.equal(readyWave2After.tasks[0]?.id, "t2");

      await dispatchCoreCommand([
        "session",
        "task-update",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        s1.session_id,
        "--task-id",
        "t2",
        "--status",
        "verified",
        "--criteria-json",
        JSON.stringify({ ac2: { verdict: "verified", evidence: "checked" } }),
      ]);

      // Read plan-get, handoff, and briefing via amora-core CLI
      const fetchedPlan = (await dispatchCoreCommand([
        "session",
        "plan-get",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        s1.session_id,
      ])) as { summary: string };
      assert.equal(fetchedPlan.summary, "Add feature1.txt");

      const handoffRes = (await dispatchCoreCommand([
        "session",
        "handoff",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        s1.session_id,
      ])) as { path: string; content: string };
      assert.ok(handoffRes.content.includes("# Amora Session Handoff"));

      const briefingRes = (await dispatchCoreCommand([
        "session",
        "briefing",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        s1.session_id,
        "--task-id",
        "t1",
      ])) as { task_id: string; briefing: string };
      assert.ok(briefingRes.briefing.includes("Create feature1.txt"));

      await transitionSession(globalPaths, project.project_id, s1.session_id, "L3_SYNC");
      await transitionSession(globalPaths, project.project_id, s1.session_id, "COMPLETED");

      // Terminal sessions cannot be claimed even with force=true
      await assert.rejects(
        () => claimSession(globalPaths, project.project_id, s1.session_id, "claude", true),
        /terminal session/,
      );
      await fs.writeFile(path.join(wt1.worktree_path, "feature1.txt"), "hello feature 1\n", "utf8");
      await execGit(wt1.worktree_path, ["add", "feature1.txt"]);
      await execGit(wt1.worktree_path, ["commit", "-m", "feat: add feature 1"]);

      const finished1 = await finishWorktree(
        project.repo_root,
        wt1.worktree_path,
        wt1.feature_branch,
        "main",
        { branch_strategy: "merge_to_base", push_on_finish: false },
      );
      assert.equal(finished1.strategy, "merge_to_base");
      assert.equal(finished1.worktree_removed, true);

      // Ephemeral session deletion leaves ZERO history behind
      await destroySession(globalPaths, project.project_id, s1.session_id);
      const s1Dir = getSessionDir(globalPaths, project.project_id, s1.session_id);
      await assert.rejects(() => fs.stat(s1Dir));

      // Verify wt2 can rebase cleanly onto updated main and finish keeping feature_branch
      await fs.writeFile(path.join(wt2.worktree_path, "hotfix2.txt"), "hotfix 2\n", "utf8");
      await execGit(wt2.worktree_path, ["add", "hotfix2.txt"]);
      await execGit(wt2.worktree_path, ["commit", "-m", "fix: hotfix 2"]);
      const syncRes = await syncWorktreeWithBase(wt2.worktree_path, "main");
      assert.equal(syncRes.ok, true);

      const finished2 = await finishWorktree(
        project.repo_root,
        wt2.worktree_path,
        wt2.feature_branch,
        "main",
        { branch_strategy: "feature_branch", push_on_finish: false },
      );
      assert.equal(finished2.branch, "fix/hotfix-two");
      await destroySession(globalPaths, project.project_id, s2.session_id);
      assert.equal((await listOpenSessions(globalPaths)).length, 0);

      // Create an orphan worktree folder and confirm reconcile detects & prunes it
      const orphanDir = path.join(globalPaths.worktreesDir, project.project_id, "sess-orphan");
      await fs.mkdir(orphanDir, { recursive: true });
      const rec = await reconcileSessionsAndWorktrees(globalPaths, { pruneOrphans: true });
      assert.equal(rec.orphan_worktrees.length, 1);
      assert.equal(rec.pruned_worktrees.length, 1);

      // Verify amora-core worktree CLI subcommands end-to-end (create -> list -> sync -> finish)
      const wtCliCreated = (await dispatchCoreCommand([
        "worktree",
        "create",
        "--amora-home",
        amoraHome,
        "--repo",
        project.repo_root,
        "--project-id",
        project.project_id,
        "--session-id",
        "sess-wtcli-0001",
        "--feature-branch",
        "feat/wt-cli-check",
        "--base-branch",
        "main",
      ])) as { worktree_path: string; feature_branch: string };
      assert.equal(wtCliCreated.feature_branch, "feat/wt-cli-check");

      const wtList = (await dispatchCoreCommand([
        "worktree",
        "list",
        "--amora-home",
        amoraHome,
        "--repo",
        project.repo_root,
      ])) as { path: string }[];
      assert.ok(wtList.length >= 2);

      const wtSync = (await dispatchCoreCommand([
        "worktree",
        "sync",
        "--amora-home",
        amoraHome,
        "--worktree",
        wtCliCreated.worktree_path,
        "--base-branch",
        "main",
      ])) as { ok: boolean };
      assert.equal(wtSync.ok, true);

      const wtFinish = (await dispatchCoreCommand([
        "worktree",
        "finish",
        "--amora-home",
        amoraHome,
        "--repo",
        project.repo_root,
        "--worktree",
        wtCliCreated.worktree_path,
        "--feature-branch",
        "feat/wt-cli-check",
        "--base-branch",
        "main",
        "--strategy",
        "feature_branch",
      ])) as { worktree_removed: boolean };
      assert.equal(wtFinish.worktree_removed, true);

      // Verify `worktree remove --delete-branch <branch>` actually deletes the branch (not swallowed as boolean)
      const wtRem = (await dispatchCoreCommand([
        "worktree",
        "create",
        "--amora-home",
        amoraHome,
        "--repo",
        project.repo_root,
        "--project-id",
        project.project_id,
        "--session-id",
        "sess-wtrem-0002",
        "--feature-branch",
        "feat/wt-rem-del",
        "--base-branch",
        "main",
      ])) as { worktree_path: string };
      await dispatchCoreCommand([
        "worktree",
        "remove",
        "--amora-home",
        amoraHome,
        "--repo",
        project.repo_root,
        "--worktree",
        wtRem.worktree_path,
        "--delete-branch",
        "feat/wt-rem-del",
      ]);
      const branchesAfter = await execGit(project.repo_root, ["branch", "--list", "feat/wt-rem-del"]);
      assert.equal(branchesAfter.stdout.trim(), "");

      // Push-on-finish WITHOUT a configured remote returns push_needs_remote_setup cleanly (never crashes)
      const wtNoRemote = await createSessionWorktree(
        globalPaths,
        project.repo_root,
        project.project_id,
        "sess-no-remote-01",
        "feat/no-remote-branch",
        "main",
      );
      await fs.writeFile(path.join(wtNoRemote.worktree_path, "local-only.txt"), "ok\n", "utf8");
      await execGit(wtNoRemote.worktree_path, ["add", "local-only.txt"]);
      await execGit(wtNoRemote.worktree_path, ["commit", "-m", "feat: local only"]);
      const noRemotePush = await finishWorktree(
        project.repo_root,
        wtNoRemote.worktree_path,
        wtNoRemote.feature_branch,
        "main",
        { branch_strategy: "feature_branch", push_on_finish: true },
      );
      assert.equal(noRemotePush.pushed, false);
      assert.equal(noRemotePush.push_needs_remote_setup, true);
      assert.ok((noRemotePush.push_error ?? "").length > 0);
      assert.equal(noRemotePush.worktree_removed, true);

      // Verify syncWorktreeWithBase aborts cleanly on rebase conflict and finishWorktree pushes to a local bare remote
      const bareRemote = path.join(tmp, "remote.git");
      await fs.mkdir(bareRemote, { recursive: true });
      await execGit(bareRemote, ["init", "--bare"]);
      await execGit(project.repo_root, ["remote", "add", "origin", bareRemote]);
      await execGit(project.repo_root, ["push", "-u", "origin", "main"]);

      const wtConflict = await createSessionWorktree(
        globalPaths,
        project.repo_root,
        project.project_id,
        "sess-conflict-01",
        "feat/conflict-branch",
        "main",
      );
      await fs.writeFile(path.join(wtConflict.worktree_path, "README.md"), "branch version\n", "utf8");
      await execGit(wtConflict.worktree_path, ["add", "README.md"]);
      await execGit(wtConflict.worktree_path, ["commit", "-m", "feat: branch readme"]);

      // Advance main with conflicting edit on README.md
      await fs.writeFile(path.join(project.repo_root, "README.md"), "main version\n", "utf8");
      await execGit(project.repo_root, ["add", "README.md"]);
      await execGit(project.repo_root, ["commit", "-m", "chore: main readme"]);

      const conflictRes = await syncWorktreeWithBase(wtConflict.worktree_path, "main");
      assert.equal(conflictRes.ok, false);
      assert.ok(conflictRes.conflicts.length >= 1);

      // Push-on-finish succeeds on a clean branch against local bare remote
      const wtPush = await createSessionWorktree(
        globalPaths,
        project.repo_root,
        project.project_id,
        "sess-push-01",
        "feat/push-branch",
        "main",
      );
      await fs.writeFile(path.join(wtPush.worktree_path, "pushed.txt"), "ok\n", "utf8");
      await execGit(wtPush.worktree_path, ["add", "pushed.txt"]);
      await execGit(wtPush.worktree_path, ["commit", "-m", "feat: pushed file"]);
      const pushRes = await finishWorktree(
        project.repo_root,
        wtPush.worktree_path,
        wtPush.feature_branch,
        "main",
        { branch_strategy: "feature_branch", push_on_finish: true },
      );
      assert.equal(pushRes.pushed, true);
      const remoteHeads = await execGit(bareRemote, ["branch", "--list", "feat/push-branch"]);
      assert.ok(remoteHeads.stdout.includes("feat/push-branch"));

      // Path traversal rejection in getSessionDir
      assert.throws(() => getSessionDir(globalPaths, "../escape", "sess-1"), /Path traversal rejected/);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("manages backlog, L3 Python FTS5 search, surface context resolution, L2 mirror catalog, purity, and preflight", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-int-ctx-"));
    try {
      const amoraHome = path.join(tmp, "amora-home");
      const repoDir = path.join(tmp, "repo");
      await fs.mkdir(repoDir, { recursive: true });
      const globalPaths = getGlobalPaths(amoraHome);
      const projectPaths = getProjectPaths(repoDir);
      const project = await registerOrResolveProject(globalPaths, repoDir, "WebStore");

      // Backlog: 3 kinds (feature, task, fix); criticality ONLY on fix (high/medium/low), rejected on task/feature
      await assert.rejects(
        () =>
          createBacklogItem(repoDir, {
            kind: "task",
            title: "Invalid severity task",
            body: "Tasks must not have criticality",
            severity: "high",
            source_command: "/amora-audit",
          }),
        /only valid for 'fix'/i,
      );
      await assert.rejects(
        () =>
          createBacklogItem(repoDir, {
            kind: "feature",
            title: "Invalid severity feature",
            body: "Features must not have criticality",
            severity: "medium",
            source_command: "/amora-backlog",
          }),
        /only valid for 'fix'/i,
      );

      const lowFix = await createBacklogItem(repoDir, {
        kind: "fix",
        title: "Minor alignment bug",
        body: "Button slightly offset",
        severity: "low",
        source_command: "/amora-audit",
      });
      const fakeSourceToken = ["npm", "abcdefghijklmnopqrstuvwxyz1234567890"].join("_");
      const highFix = await createBacklogItem(repoDir, {
        kind: "fix",
        title: "Patch high-priority leak",
        body: "Fix ghp_1234567890abcdefghij1234567890 leak",
        severity: "high",
        source_command: `/amora-audit token=${fakeSourceToken}`,
      });
      const techTask = await createBacklogItem(repoDir, {
        kind: "task",
        title: "Refactor build pipeline",
        body: "Split unit and integration steps",
        source_command: "/amora-audit",
      });
      const feat = await createBacklogItem(repoDir, {
        kind: "feature",
        title: "Add subscription billing",
        body: "Monthly plans",
        source_command: "/amora-backlog",
      });

      const fixes = await listBacklogItems(repoDir, "fix");
      assert.equal(fixes.length, 2);
      const firstFix = fixes[0];
      assert.ok(firstFix !== undefined);
      assert.equal(firstFix.id, highFix.id);
      assert.equal(fixes[1]?.id, lowFix.id);
      assert.ok(!firstFix.body.includes("ghp_1234567890"));
      assert.ok(!firstFix.source_command.includes("npm_abcd"));

      const counts = await getBacklogCounts(repoDir);
      assert.deepEqual(counts, { features: 1, tasks: 1, fixes: 2, fixes_high: 1 });

      // Update backlog item title/severity & confirm global recent backlog listing
      const updatedFix = await updateBacklogItem(repoDir, "fix", lowFix.id, {
        title: "Elevated alignment bug",
        severity: "medium",
      });
      assert.equal(updatedFix.title, "Elevated alignment bug");
      assert.equal(updatedFix.severity, "medium");

      const allItems = await listAllBacklogItems(repoDir);
      assert.equal(allItems.length, 4);
      const globalRecent = await listRecentGlobalBacklog(globalPaths, 5);
      assert.equal(globalRecent.length, 4);
      assert.equal(globalRecent[0]?.project_name, "WebStore");

      const tasks = await listBacklogItems(repoDir, "task");
      assert.equal(tasks.length, 1);
      const firstTaskItem = tasks[0];
      assert.ok(firstTaskItem !== undefined);
      assert.equal(firstTaskItem.id, techTask.id);
      assert.equal(firstTaskItem.severity, undefined);

      const features = await listBacklogItems(repoDir, "feature");
      assert.equal(features.length, 1);
      assert.equal(features[0]?.id, feat.id);
      assert.equal(await deleteBacklogItem(repoDir, "fix", highFix.id), true);
      assert.equal((await listBacklogItems(repoDir, "fix")).length, 1);

      // Level 3 Business Domain + real Python sqlite3 FTS5 index
      await fs.mkdir(projectPaths.level3FeaturesDir, { recursive: true });
      await fs.writeFile(
        projectPaths.level3SkillMdFile,
        "# WebStore Domain\n\nE-commerce storefront.\n",
        "utf8",
      );
      await fs.writeFile(
        path.join(projectPaths.level3FeaturesDir, "k7m2-checkout.md"),
        "# Instant Checkout\n\nIdempotent Pix payments with ledger receipts.\n",
        "utf8",
      );

      const ensured1 = await ensureL3IndexFresh(globalPaths, project.project_id, repoDir);
      assert.equal(ensured1.rebuilt, true);
      assert.equal(ensured1.doc_count, 2);

      const ensured2 = await ensureL3IndexFresh(globalPaths, project.project_id, repoDir);
      assert.equal(ensured2.rebuilt, false);

      // Per-worktree isolation: a second checkout path gets its own distinct SQLite cache file
      const altWorktreeDir = path.join(tmp, "repo-wt-alt");
      await fs.cp(repoDir, altWorktreeDir, { recursive: true });
      const ensuredAlt = await ensureL3IndexFresh(globalPaths, project.project_id, altWorktreeDir);
      assert.notEqual(ensuredAlt.db_path, ensured1.db_path);

      const searchRes = await searchL3Domain(globalPaths, project.project_id, repoDir, "idempotent Pix");
      assert.ok(searchRes.results.length >= 1);
      assert.equal(searchRes.results[0]?.rel_path, "references/features/k7m2-checkout.md");

      // Surface-selective context resolution: CLI skips UI craft & motion; Web enables them
      const cliBundle = await resolveContextBundle(globalPaths, repoDir, {
        surfaces: ["cli"],
      });
      assert.equal(cliBundle.has_graphical_ui, false);
      assert.equal(cliBundle.level1_skills.some((s) => s.id === "ui-craft-anti-slop"), false);
      assert.equal(cliBundle.level1_skills.some((s) => s.id === "ux-accessibility-ergonomics"), true);

      // CLI --include-brand-identity boolean flag via dispatchCoreCommand
      const brandCliBundle = (await dispatchCoreCommand([
        "context",
        "resolve",
        "--amora-home",
        amoraHome,
        "--include-brand-identity",
        "--repo",
        repoDir,
        "--surfaces",
        "cli",
      ])) as { level1_skills: { id: string }[] };
      assert.equal(brandCliBundle.level1_skills.some((s) => s.id === "brand-identity"), true);

      const webBundle = await resolveContextBundle(globalPaths, repoDir, {
        surfaces: ["web"],
        projectId: project.project_id,
        query: "ledger receipts",
      });
      assert.equal(webBundle.has_graphical_ui, true);
      assert.equal(webBundle.level1_skills.some((s) => s.id === "ui-craft-anti-slop"), true);
      assert.equal(webBundle.level1_skills.some((s) => s.id === "motion-interaction-design"), true);
      assert.equal(webBundle.level3_hits.length, 1);

      // Level 2 Option A full-mirror catalog + 30-day fixed TTL + version_line isolation
      const sampleL2 = path.join(tmp, "sample-l2");
      await fs.mkdir(path.join(sampleL2, "upstream", "level-1"), { recursive: true });
      await fs.mkdir(path.join(sampleL2, "references"), { recursive: true });
      await fs.mkdir(path.join(sampleL2, "tests"), { recursive: true });
      await fs.writeFile(path.join(sampleL2, "SKILL.md"), "# Tech Sample\n", "utf8");
      await fs.writeFile(path.join(sampleL2, "manifest.json"), '{"name":"tech-sample"}\n', "utf8");
      await fs.writeFile(path.join(sampleL2, "references", "guide.md"), "# Guide\n", "utf8");
      await fs.writeFile(path.join(sampleL2, "upstream", "source.md"), "Official doc\n", "utf8");
      await fs.writeFile(path.join(sampleL2, "tests", "test_skill.py"), "import unittest\n", "utf8");

      // Seed project.json so mirrorCatalogSkillToProject auto-updates level2_skills
      await fs.writeFile(
        projectPaths.projectManifestFile,
        JSON.stringify(
          {
            schema_version: "1.0",
            project_id: project.project_id,
            name: "WebStore",
            surfaces: ["web"],
            stack: ["sample"],
            level2_skills: [],
            warnings_as_errors: true,
            lts_sts_only: true,
            created_at: "2027-01-01T00:00:00Z",
            updated_at: "2027-01-01T00:00:00Z",
          },
          null,
          2,
        ),
        "utf8",
      );

      const day0 = new Date("2027-01-01T00:00:00Z");
      await putCatalogSkill(globalPaths, "tech-sample", sampleL2, {
        stack_tags: ["sample"],
        now: day0,
      });

      const freshHit = await getFreshCatalogSkill(
        globalPaths,
        "tech-sample",
        new Date("2027-01-20T00:00:00Z"),
      );
      assert.ok(freshHit !== null);

      const expiredHit = await getFreshCatalogSkill(
        globalPaths,
        "tech-sample",
        new Date("2027-02-05T00:00:00Z"),
      );
      assert.equal(expiredHit, null);

      const cachedMirror = await mirrorCatalogSkillToProject(
        globalPaths,
        "tech-sample",
        repoDir,
        new Date("2027-01-15T00:00:00Z"),
      );
      assert.equal(cachedMirror.reused, true);
      await fs.access(path.join(cachedMirror.target_dir, "upstream", "source.md"));

      // Distinct version_line entries coexist cleanly without clobbering
      await putCatalogSkill(globalPaths, "tech-sample", sampleL2, {
        stack_tags: ["sample"],
        version_line: "node26",
        now: day0,
      });
      const v26Hit = await getFreshCatalogSkill(
        globalPaths,
        "tech-sample",
        new Date("2027-01-20T00:00:00Z"),
        "node26",
      );
      assert.ok(v26Hit !== null);
      assert.equal(v26Hit.entry.version_line, "node26");
      assert.ok(v26Hit.skill_dir.endsWith("tech-sample@node26"));

      // Confirm project.json level2_skills was automatically updated
      const updatedManifest = JSON.parse(
        await fs.readFile(projectPaths.projectManifestFile, "utf8"),
      ) as { level2_skills: string[] };
      assert.ok(updatedManifest.level2_skills.includes("tech-sample"));

      // Project status summary + 7-day dependency staleness + record-update + recent projects
      const statusBefore = await getProjectStatusSummary(globalPaths, repoDir);
      assert.equal(statusBefore.name, "WebStore");
      assert.equal(statusBefore.update_older_than_7_days, true);
      assert.deepEqual(statusBefore.backlog_counts, {
        features: 1,
        tasks: 1,
        fixes: 1,
        fixes_high: 0,
      });

      await recordProjectDependencyUpdate(globalPaths, repoDir, "2027-01-30T12:00:00.000Z");
      const statusAfter = await getProjectStatusSummary(
        globalPaths,
        repoDir,
        new Date("2027-01-31T12:00:00Z"),
      );
      assert.equal(statusAfter.update_older_than_7_days, false);
      assert.equal(statusAfter.last_dependency_update_at, "2027-01-30T12:00:00.000Z");

      const recentProjects = await listRecentProjects(globalPaths, 5);
      assert.equal(recentProjects.total_projects, 1);
      assert.equal(recentProjects.recent.length, 1);
      assert.equal(recentProjects.recent[0]?.project_id, project.project_id);

      // Silent obsolete L2 skill removal deletes skill dir & syncs project.json
      const removedL2 = await removeProjectLevel2Skill(repoDir, "tech-sample");
      assert.equal(removedL2.removed, true);
      await assert.rejects(() => fs.stat(path.join(projectPaths.level2SkillsDir, "tech-sample")));
      const manifestAfterRemoval = JSON.parse(
        await fs.readFile(projectPaths.projectManifestFile, "utf8"),
      ) as { level2_skills: string[] };
      assert.equal(manifestAfterRemoval.level2_skills.includes("tech-sample"), false);

      // Re-mirror tech-sample so subsequent purity checks run against a populated L2 folder
      await mirrorCatalogSkillToProject(
        globalPaths,
        "tech-sample",
        repoDir,
        new Date("2027-01-15T00:00:00Z"),
      );

      // Brownfield pragmatism: warning_policy='no_new_warnings', legacy_versions=true, git_remote_provider='github' pass purity
      const brownfieldManifest = JSON.parse(
        await fs.readFile(projectPaths.projectManifestFile, "utf8"),
      ) as Record<string, unknown>;
      brownfieldManifest["warning_policy"] = "no_new_warnings";
      brownfieldManifest["legacy_versions"] = true;
      brownfieldManifest["git_remote_provider"] = "github";
      await fs.writeFile(
        projectPaths.projectManifestFile,
        `${JSON.stringify(brownfieldManifest, null, 2)}\n`,
        "utf8",
      );
      assert.equal((await validateProjectAmoraPurity(repoDir)).ok, true);

      // Invalid warning_policy / git_remote_provider caught by purity validator
      brownfieldManifest["warning_policy"] = "ignore_all";
      brownfieldManifest["git_remote_provider"] = "bitbucket";
      await fs.writeFile(
        projectPaths.projectManifestFile,
        `${JSON.stringify(brownfieldManifest, null, 2)}\n`,
        "utf8",
      );
      const invalidBrownfieldPurity = await validateProjectAmoraPurity(repoDir);
      assert.equal(invalidBrownfieldPurity.ok, false);
      assert.ok(invalidBrownfieldPurity.violations.some((v) => v.code === "INVALID_MANIFEST"));
      brownfieldManifest["warning_policy"] = "strict_zero";
      brownfieldManifest["git_remote_provider"] = "none";
      await fs.writeFile(
        projectPaths.projectManifestFile,
        `${JSON.stringify(brownfieldManifest, null, 2)}\n`,
        "utf8",
      );

      // Purity validator passes on clean .amora/ (nested upstream/level-1 must NOT false-positive)
      const cleanPurity = await validateProjectAmoraPurity(repoDir);
      assert.equal(cleanPurity.ok, true);

      // Corrupt project.json must be caught as INVALID_MANIFEST (never swallowed)
      const origManifestRaw = await fs.readFile(projectPaths.projectManifestFile, "utf8");
      await fs.writeFile(projectPaths.projectManifestFile, "{ broken json", "utf8");
      const corruptPurity = await validateProjectAmoraPurity(repoDir);
      assert.equal(corruptPurity.ok, false);
      assert.ok(corruptPurity.violations.some((v) => v.code === "INVALID_MANIFEST"));
      await fs.writeFile(projectPaths.projectManifestFile, origManifestRaw, "utf8");

      // Valid .amora/test-tiers.json passes validate + plan + purity; invalid triggers INVALID_TEST_TIERS
      await fs.writeFile(
        projectPaths.testTiersFile,
        JSON.stringify(
          {
            schema_version: "1.0",
            timeouts: { safety_multiplier: 1.5, minimum_run_minutes: 5, ci_overhead_minutes: 5 },
            docs_only_patterns: ["*.md", "docs/**"],
            shared_triggers: ["package.json"],
            tiers: {
              fast: { commands: ["npm run test:unit"], measured_minutes: 2 },
              smoke: { commands: ["npm run test:smoke"], measured_minutes: 2 },
              full: { commands: ["npm run test:all"], measured_minutes: 10 },
            },
            areas: {
              checkout: {
                patterns: ["src/checkout/**"],
                commands: ["npm run test:checkout"],
                measured_minutes: 3,
              },
            },
            platforms: {
              default_platform: "linux",
              all_platforms: ["linux", "macos", "windows"],
              cross_os_triggers: ["installers/**"],
            },
          },
          null,
          2,
        ),
        "utf8",
      );
      const validTiersCli = (await dispatchCoreCommand([
        "test-tiers",
        "validate",
        "--amora-home",
        amoraHome,
        "--repo",
        repoDir,
      ])) as { valid: boolean; areas: string[] };
      assert.equal(validTiersCli.valid, true);
      assert.deepEqual(validTiersCli.areas, ["checkout"]);

      const plannedTiersCli = (await dispatchCoreCommand([
        "test-tiers",
        "plan",
        "--amora-home",
        amoraHome,
        "--repo",
        repoDir,
        "--tier",
        "affected",
        "--files",
        "src/checkout/pay.ts",
      ])) as { tier: string; selected_areas: string[]; platforms: string[]; cross_os_triggered: boolean };
      assert.equal(plannedTiersCli.tier, "affected");
      assert.deepEqual(plannedTiersCli.selected_areas, ["checkout"]);
      assert.deepEqual(plannedTiersCli.platforms, ["linux"]);
      assert.equal(plannedTiersCli.cross_os_triggered, false);

      assert.equal((await validateProjectAmoraPurity(repoDir)).ok, true);
      await fs.writeFile(projectPaths.testTiersFile, '{"schema_version":"9.9"}\n', "utf8");
      const badTiersPurity = await validateProjectAmoraPurity(repoDir);
      assert.equal(badTiersPurity.ok, false);
      assert.ok(badTiersPurity.violations.some((v) => v.code === "INVALID_TEST_TIERS"));
      await fs.rm(projectPaths.testTiersFile, { force: true });

      // Incomplete L2 mirror (missing tests/) must trigger INCOMPLETE_L2_SKILL
      await fs.mkdir(path.join(projectPaths.level2SkillsDir, "broken-l2"), { recursive: true });
      await fs.writeFile(path.join(projectPaths.level2SkillsDir, "broken-l2", "SKILL.md"), "# Broken\n", "utf8");
      const incompletePurity = await validateProjectAmoraPurity(repoDir);
      assert.equal(incompletePurity.ok, false);
      assert.ok(incompletePurity.violations.some((v) => v.code === "INCOMPLETE_L2_SKILL"));
      await fs.rm(path.join(projectPaths.level2SkillsDir, "broken-l2"), { recursive: true, force: true });

      await fs.mkdir(path.join(projectPaths.skillsDir, "level-1"), { recursive: true });
      await fs.writeFile(path.join(projectPaths.amoraDir, "leak.sqlite"), "", "utf8");
      const dirtyPurity = await validateProjectAmoraPurity(repoDir);
      assert.equal(dirtyPurity.ok, false);
      assert.ok(dirtyPurity.violations.some((v) => v.code === "LEVEL1_IN_REPO"));
      assert.ok(dirtyPurity.violations.some((v) => v.code === "SQLITE_IN_REPO"));

      // Preflight & core CLI dispatcher (including detected_os_locale, settings reset, project inspect)
      const preflight = await runPreflight(globalPaths, {
        currentVersion: "1.0.0",
        homeDir: path.join(tmp, "fake-home"),
        skipSystemAppProbe: true,
        env: { AMORA_DISABLE_UPDATE_CHECK: "1", PATH: "", LANG: "pt_BR.UTF-8" },
      });
      assert.equal(preflight.open_sessions_count, 0);
      assert.equal(preflight.update.status, "skipped_disabled");
      assert.equal(preflight.detected_os_locale, "pt-BR");

      const cliRes = (await dispatchCoreCommand([
        "settings",
        "get",
        "--amora-home",
        amoraHome,
      ])) as { schema_version: string };
      assert.equal(cliRes.schema_version, "1.0");

      const resetRes = (await dispatchCoreCommand([
        "settings",
        "reset",
        "--amora-home",
        amoraHome,
      ])) as { onboarding_completed: boolean; profile: { persona: string; question_style: string } };
      assert.equal(resetRes.onboarding_completed, false);
      assert.equal(resetRes.profile.persona, "developer");
      assert.equal(resetRes.profile.question_style, "grouped");

      const inspectRes = (await dispatchCoreCommand([
        "project",
        "inspect",
        "--amora-home",
        amoraHome,
        "--repo",
        repoDir,
      ])) as { classification: string; recommended_mode: string };
      assert.equal(inspectRes.classification, "already_initialized");
      assert.equal(inspectRes.recommended_mode, "already_initialized");

      // CLI security detect + run via dispatchCoreCommand
      const secDetect = (await dispatchCoreCommand([
        "security",
        "detect",
        "--amora-home",
        amoraHome,
        "--repo",
        repoDir,
      ])) as { applicable_scanners: string[] };
      assert.ok(secDetect.applicable_scanners.includes("gitleaks"));

      const secRun = (await dispatchCoreCommand([
        "security",
        "run",
        "--amora-home",
        amoraHome,
        "--repo",
        repoDir,
        "--scanners",
        "gitleaks",
        "--mode",
        "full",
      ])) as { mode: string; counts: { total: number } };
      assert.equal(secRun.mode, "full");
      assert.equal(typeof secRun.counts.total, "number");

      // CLI session plan + transition with worktree/feature-branch attachment
      const createdSess = (await dispatchCoreCommand([
        "session",
        "create",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--repo",
        repoDir,
        "--command",
        "project",
        "--label",
        "cli-plan-test",
        "--base-branch",
        "main",
      ])) as { session_id: string };

      const transitionedSess = (await dispatchCoreCommand([
        "session",
        "transition",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        createdSess.session_id,
        "--state",
        "PLAN_DRAFT",
        "--feature-branch",
        "feat/cli-plan-test",
        "--worktree",
        path.join(tmp, "wt-demo"),
      ])) as { feature_branch?: string; worktree_path?: string; state: string };
      assert.equal(transitionedSess.state, "PLAN_DRAFT");
      assert.equal(transitionedSess.feature_branch, "feat/cli-plan-test");
      assert.ok(transitionedSess.worktree_path?.endsWith("wt-demo"));

      const savedPlan = (await dispatchCoreCommand([
        "session",
        "plan",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        createdSess.session_id,
        "--json",
        JSON.stringify({
          summary: "Born-green scaffold plan",
          tasks: [
            {
              id: "t1",
              title: "Initialize scaffold",
              wave: 1,
              scope_files: ["README.md"],
              skills_needed: [],
              depends_on: [],
              acceptance_criteria: [
                { id: "ac1", given: "clean repo", when: "scaffold runs", then: "smoke test passes", verdict: "pending" },
              ],
              status: "pending",
            },
          ],
        }),
      ])) as { summary: string; tasks: unknown[] };
      assert.equal(savedPlan.summary, "Born-green scaffold plan");
      assert.equal(savedPlan.tasks.length, 1);

      await dispatchCoreCommand([
        "session",
        "destroy",
        "--amora-home",
        amoraHome,
        "--project-id",
        project.project_id,
        "--session-id",
        createdSess.session_id,
      ]);

      // Project reconciliation detects deleted repo
      const ghostRepo = path.join(tmp, "ghost");
      await fs.mkdir(ghostRepo, { recursive: true });
      await registerOrResolveProject(globalPaths, ghostRepo, "Ghost");
      await fs.rm(ghostRepo, { recursive: true, force: true });
      const projRec = await reconcileProjects(globalPaths, true);
      assert.equal(projRec.missing.length, 1);
      assert.equal(projRec.active.length, 1);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
