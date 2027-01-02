import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { promisify } from "node:util";
import {
  computeCiTimeoutMinutes,
  computeRunTimeoutMinutes,
  matchesAnyGlob,
  planTestTiers,
  validateTestTiersConfig,
  type TestTiersConfig,
} from "../../src/core/test-tiers/planner.js";

const execFileAsync = promisify(execFile);
const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");

function sampleCrossPlatformConfig(): TestTiersConfig {
  return {
    schema_version: "1.0",
    timeouts: {
      safety_multiplier: 1.5,
      minimum_run_minutes: 5,
      ci_overhead_minutes: 6,
    },
    docs_only_patterns: ["*.md", "docs/**", ".amora/skills/level-3/**"],
    shared_triggers: ["package.json", "src/shared/**"],
    tiers: {
      fast: { commands: ["npm run lint", "npm run test:unit"], measured_minutes: 2 },
      smoke: { commands: ["npm run test:smoke"], measured_minutes: 3 },
      full: { commands: ["npm run test:all"], measured_minutes: 12 },
    },
    areas: {
      prompts: {
        patterns: ["prompts/**"],
        commands: ["npm run test:prompts"],
        measured_minutes: 2,
      },
      billing: {
        patterns: ["src/billing/**", "tests/billing/**"],
        commands: ["npm run test:billing"],
        measured_minutes: 4,
      },
    },
    platforms: {
      default_platform: "linux",
      all_platforms: ["linux", "macos", "windows"],
      cross_os_triggers: ["src/billing/**", "installers/**"],
    },
  };
}

await describe("selective test tiers planner (core + Amora script)", async () => {
  await it("validates schema strictly and computes dynamic timeouts", () => {
    const valid = validateTestTiersConfig(sampleCrossPlatformConfig());
    assert.equal(valid.schema_version, "1.0");
    assert.equal(computeRunTimeoutMinutes(2, valid.timeouts), 5);
    assert.equal(computeRunTimeoutMinutes(10, valid.timeouts), 15);
    assert.equal(computeCiTimeoutMinutes(15, valid.timeouts), 21);

    assert.equal(matchesAnyGlob("src\\billing\\invoice.ts", ["src/billing/**"]), true);
    assert.equal(matchesAnyGlob("docs/guide/intro.md", ["docs/**"]), true);
    assert.equal(matchesAnyGlob("src/other.ts", ["docs/**"]), false);

    assert.throws(
      () => validateTestTiersConfig({ ...sampleCrossPlatformConfig(), schema_version: "2.0" }),
      /schema_version/,
    );
    assert.throws(
      () =>
        validateTestTiersConfig({
          ...sampleCrossPlatformConfig(),
          platforms: {
            default_platform: "freebsd",
            all_platforms: ["linux", "macos"],
            cross_os_triggers: [],
          },
        }),
      /must be listed in 'platforms.all_platforms'/,
    );
  });

  await it("plans fast, affected (Linux-first vs cross-OS), docs-only, shared-trigger, and fail-closed full tiers", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-tiers-unit-"));
    try {
      await fs.mkdir(path.join(tmp, ".amora"), { recursive: true });
      await fs.writeFile(
        path.join(tmp, ".amora", "test-tiers.json"),
        `${JSON.stringify(sampleCrossPlatformConfig(), null, 2)}\n`,
        "utf8",
      );

      // 1. Explicit fast tier -> single fast step, Linux default only
      const fastPlan = await planTestTiers(tmp, { tier: "fast" });
      assert.equal(fastPlan.tier, "fast");
      assert.deepEqual(fastPlan.platforms, ["linux"]);
      assert.equal(fastPlan.steps.length, 1);
      assert.equal(fastPlan.steps[0]?.kind, "fast");

      // 2. Docs-only change -> skips area/smoke steps, Linux default only
      const docsPlan = await planTestTiers(tmp, {
        tier: "affected",
        files: ["README.md", "docs/getting-started.md"],
      });
      assert.equal(docsPlan.tier, "affected");
      assert.equal(docsPlan.is_docs_only, true);
      assert.deepEqual(docsPlan.selected_areas, []);
      assert.deepEqual(docsPlan.platforms, ["linux"]);
      assert.equal(docsPlan.steps.length, 1);

      // 3. OS-independent area change (prompts/**) -> fast + area:prompts + smoke, Linux ONLY
      const promptsPlan = await planTestTiers(tmp, {
        tier: "affected",
        files: ["prompts/welcome.md"],
      });
      assert.equal(promptsPlan.tier, "affected");
      assert.deepEqual(promptsPlan.selected_areas, ["prompts"]);
      assert.equal(promptsPlan.cross_os_triggered, false);
      assert.deepEqual(promptsPlan.platforms, ["linux"]);
      assert.deepEqual(
        promptsPlan.steps.map((s) => s.id),
        ["fast", "area:prompts", "smoke"],
      );

      // 4. OS-sensitive area change (src/billing/**) -> expands to full OS matrix!
      const billingPlan = await planTestTiers(tmp, {
        tier: "affected",
        files: ["src/billing/tax.ts"],
      });
      assert.equal(billingPlan.tier, "affected");
      assert.deepEqual(billingPlan.selected_areas, ["billing"]);
      assert.equal(billingPlan.cross_os_triggered, true);
      assert.deepEqual(billingPlan.platforms, ["linux", "macos", "windows"]);

      // 5. Shared trigger -> expands fail-closed to full + all OSes
      const sharedPlan = await planTestTiers(tmp, {
        tier: "affected",
        files: ["src/shared/types.ts"],
      });
      assert.equal(sharedPlan.tier, "full");
      assert.ok(sharedPlan.forced_full_reason?.includes("Shared/infrastructure"));
      assert.deepEqual(sharedPlan.platforms, ["linux", "macos", "windows"]);

      // 6. Unmapped non-docs file -> fail-closed expansion to full + all OSes
      const unmappedPlan = await planTestTiers(tmp, {
        tier: "affected",
        files: ["mystery/new-module.ts"],
      });
      assert.equal(unmappedPlan.tier, "full");
      assert.ok(unmappedPlan.forced_full_reason?.includes("Unmapped"));

      // 7. Invalid Git base ref -> throws locally, fails closed to full in CI
      await assert.rejects(
        () => planTestTiers(tmp, { tier: "affected", base: "refs/heads/does-not-exist", isCi: false }),
        /does not exist/,
      );
      const ciFallback = await planTestTiers(tmp, {
        tier: "affected",
        base: "refs/heads/does-not-exist",
        isCi: true,
      });
      assert.equal(ciFallback.tier, "full");
      assert.ok(ciFallback.forced_full_reason?.includes("fail-closed"));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("plans Amora's own selective test tiers with Linux-first cross-OS gating and per-skill verify:content", async () => {
    const scriptPath = path.join(REPO_ROOT, "scripts", "test-tiers.mjs");
    const runPlan = async (
      args: readonly string[],
      extraEnv: NodeJS.ProcessEnv = {},
    ): Promise<Record<string, unknown>> => {
      const { stdout } = await execFileAsync(process.execPath, [scriptPath, "plan", ...args], {
        cwd: REPO_ROOT,
        env: { ...process.env, ...extraEnv },
      });
      return JSON.parse(stdout) as Record<string, unknown>;
    };

    // Pure docs -> Linux only, no integration/E2E/verify-content
    const docs = await runPlan(["--tier", "affected", "--files", "README.md,docs/getting-started.md"]);
    assert.equal(docs["isDocsOnly"], true);
    assert.equal(docs["crossOsTriggered"], false);
    assert.deepEqual(docs["platforms"], ["ubuntu-latest"]);
    assert.equal(docs["verifyContentMode"], "none");

    // Command markdown edit -> Linux ONLY (never spins up macOS/Windows VMs!), checks commands+protocols
    const cmdEdit = await runPlan(["--tier", "affected", "--files", "content/commands/amora.md"]);
    assert.equal(cmdEdit["tier"], "affected");
    assert.equal(cmdEdit["crossOsTriggered"], false);
    assert.deepEqual(cmdEdit["platforms"], ["ubuntu-latest"]);
    assert.equal(cmdEdit["verifyContentMode"], "only");
    assert.deepEqual(cmdEdit["verifyContentOnly"], ["commands", "protocols"]);

    // Single Level 1 skill edit -> Linux ONLY, checks ONLY that skill (+ smoke commands/protocols)
    const l1Edit = await runPlan([
      "--tier",
      "affected",
      "--files",
      "content/skills/level-1/software-testing/references/proportional-testing-pyramid.md",
    ]);
    assert.equal(l1Edit["crossOsTriggered"], false);
    assert.deepEqual(l1Edit["platforms"], ["ubuntu-latest"]);
    const onlyTargets = l1Edit["verifyContentOnly"] as string[];
    assert.ok(onlyTargets.includes("skills/level-1/software-testing"));
    assert.ok(!onlyTargets.includes("skills/level-1/brand-identity"));

    // Runtime TS CLI edit -> expands to all 3 OSes!
    const cliEdit = await runPlan(["--tier", "affected", "--files", "src/cli/doctor.ts"]);
    assert.equal(cliEdit["crossOsTriggered"], true);
    assert.deepEqual(cliEdit["platforms"], ["ubuntu-latest", "macos-latest", "windows-latest"]);
    assert.ok((cliEdit["integrationTests"] as string[]).includes("dist/tests/integration/cli-public.test.js"));

    // Shared trigger (package.json) -> expands fail-closed to full across all 3 OSes
    const sharedEdit = await runPlan(["--tier", "affected", "--files", "package.json"]);
    assert.equal(sharedEdit["tier"], "full");
    assert.equal(sharedEdit["verifyContentMode"], "all");
    assert.equal(sharedEdit["runE2e"], true);
    assert.deepEqual(sharedEdit["platforms"], ["ubuntu-latest", "macos-latest", "windows-latest"]);

    // Tag ref auto-resolves to full
    const tagPlan = await runPlan(["--tier", "auto"], { GITHUB_REF: "refs/tags/v1.0.0-rc.1" });
    assert.equal(tagPlan["tier"], "full");
    assert.deepEqual(tagPlan["platforms"], ["ubuntu-latest", "macos-latest", "windows-latest"]);
  });
});
