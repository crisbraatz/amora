import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { getGlobalPaths } from "../../src/core/paths.js";
import {
  createDefaultSettings,
  loadSettings,
  resetSettings,
  updateSettings,
  validateSettings,
} from "../../src/core/settings.js";

await describe("global settings (2 profiles, question_style, 4 Git combinations, zero models)", async () => {
  await it("loads defaults and persists all 6 global preferences atomically", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-settings-"));
    try {
      const globalPaths = getGlobalPaths(tmp);
      const defaults = await loadSettings(globalPaths);
      assert.equal(defaults.onboarding_completed, false);
      assert.equal(defaults.profile.persona, "developer");
      assert.equal(defaults.profile.language, "auto");
      assert.equal(defaults.profile.explanation_style, "balanced");
      assert.equal(defaults.profile.question_style, "grouped");
      assert.equal(defaults.workflow.autonomy_level, "balanced");
      assert.equal(defaults.workflow.git_finish_policy.branch_strategy, "feature_branch");
      assert.equal(defaults.workflow.git_finish_policy.push_on_finish, false);
      assert.equal("models" in defaults, false);

      // Persist all 4 Git combinations + non_developer + one_by_one
      const updated = await updateSettings(globalPaths, {
        onboarding_completed: true,
        profile: {
          persona: "non_developer",
          language: "pt-BR",
          explanation_style: "teaching",
          question_style: "one_by_one",
        },
        workflow: {
          autonomy_level: "guided",
          git_finish_policy: {
            branch_strategy: "merge_to_base",
            push_on_finish: true,
          },
        },
      });
      assert.equal(updated.onboarding_completed, true);
      assert.equal(updated.profile.persona, "non_developer");
      assert.equal(updated.profile.language, "pt-BR");
      assert.equal(updated.profile.question_style, "one_by_one");
      assert.equal(updated.workflow.git_finish_policy.branch_strategy, "merge_to_base");
      assert.equal(updated.workflow.git_finish_policy.push_on_finish, true);

      const reloaded = await loadSettings(globalPaths);
      assert.deepEqual(reloaded, updated);

      // Reset to defaults while keeping onboarding completed
      const resetKeep = await resetSettings(globalPaths, { keepOnboardingCompleted: true });
      assert.equal(resetKeep.onboarding_completed, true);
      assert.equal(resetKeep.profile.persona, "developer");
      assert.equal(resetKeep.profile.question_style, "grouped");
      assert.equal(resetKeep.workflow.git_finish_policy.branch_strategy, "feature_branch");
      assert.equal(resetKeep.workflow.git_finish_policy.push_on_finish, false);

      // Full reset clears onboarding_completed too
      const resetFull = await resetSettings(globalPaths);
      assert.deepEqual(resetFull, createDefaultSettings());
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("strictly rejects removed models config, legacy 3-persona values, and unknown keys", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-settings-reject-"));
    try {
      const globalPaths = getGlobalPaths(tmp);

      // Removed `models` section must be rejected in both patch and full validation
      await assert.rejects(
        () =>
          updateSettings(globalPaths, {
            models: { mode: "auto", overrides: {} },
          } as unknown as Parameters<typeof updateSettings>[1]),
        /Unknown settings key 'models'/,
      );

      assert.throws(() => {
        validateSettings({
          ...createDefaultSettings(),
          models: { mode: "auto", overrides: {} },
        });
      }, /Unknown settings key 'models'/);

      // Legacy 3-persona names must be rejected
      for (const legacyPersona of ["layperson", "intermediate", "expert"]) {
        await assert.rejects(
          () =>
            updateSettings(globalPaths, {
              profile: { persona: legacyPersona as unknown as "developer" },
            }),
          /Invalid persona/,
        );
      }

      // Invalid question_style must be rejected
      await assert.rejects(
        () =>
          updateSettings(globalPaths, {
            profile: { question_style: "random" as unknown as "grouped" },
          }),
        /Invalid question_style/,
      );

      // Unknown flat keys must be rejected
      await assert.rejects(
        () =>
          updateSettings(globalPaths, {
            language: "pt-BR",
          } as unknown as Parameters<typeof updateSettings>[1]),
        /Unknown settings key 'language'/,
      );
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
