import path from "node:path";
import type {
  AmoraSettings,
  AutonomyLevel,
  BranchStrategy,
  ExplanationStyle,
  PersonaLevel,
  QuestionStyle,
} from "../shared/types.js";
import { readJsonIfExists, withFileLock, writeJsonAtomic } from "./fs-atomic.js";
import type { AmoraGlobalPaths } from "./paths.js";

const VALID_PERSONAS = new Set<PersonaLevel>(["non_developer", "developer"]);
const VALID_EXPLANATION_STYLES = new Set<ExplanationStyle>(["concise", "balanced", "teaching"]);
const VALID_QUESTION_STYLES = new Set<QuestionStyle>(["grouped", "one_by_one"]);
const VALID_AUTONOMY_LEVELS = new Set<AutonomyLevel>(["guided", "balanced", "autonomous"]);
const VALID_BRANCH_STRATEGIES = new Set<BranchStrategy>(["feature_branch", "merge_to_base"]);

export interface SettingsPatch {
  readonly onboarding_completed?: boolean;
  readonly profile?: {
    readonly persona?: PersonaLevel;
    readonly language?: string;
    readonly explanation_style?: ExplanationStyle;
    readonly question_style?: QuestionStyle;
  };
  readonly workflow?: {
    readonly autonomy_level?: AutonomyLevel;
    readonly git_finish_policy?: {
      readonly branch_strategy?: BranchStrategy;
      readonly push_on_finish?: boolean;
    };
  };
}

export function createDefaultSettings(): AmoraSettings {
  return {
    schema_version: "1.0",
    onboarding_completed: false,
    profile: {
      persona: "developer",
      language: "auto",
      explanation_style: "balanced",
      question_style: "grouped",
    },
    workflow: {
      autonomy_level: "balanced",
      git_finish_policy: {
        branch_strategy: "feature_branch",
        push_on_finish: false,
      },
    },
  };
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

const ALLOWED_ROOT_KEYS = new Set(["schema_version", "onboarding_completed", "profile", "workflow"]);
const ALLOWED_PATCH_TOP_KEYS = new Set(["onboarding_completed", "profile", "workflow"]);
const ALLOWED_PROFILE_KEYS = new Set(["persona", "language", "explanation_style", "question_style"]);
const ALLOWED_WORKFLOW_KEYS = new Set(["autonomy_level", "git_finish_policy"]);
const ALLOWED_GIT_FINISH_KEYS = new Set(["branch_strategy", "push_on_finish"]);

function assertAllowedKeys(
  obj: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  scope: string,
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new Error(
        `Unknown settings key '${key}' in ${scope}. Allowed keys: ${[...allowed].join(", ")}.`,
      );
    }
  }
}

export function validateSettings(raw: unknown): AmoraSettings {
  if (!isRecord(raw)) {
    throw new Error("Settings payload must be a JSON object.");
  }
  assertAllowedKeys(raw, ALLOWED_ROOT_KEYS, "root");
  if (raw["schema_version"] !== "1.0") {
    throw new Error(`Unsupported settings schema_version: '${String(raw["schema_version"])}'.`);
  }
  const profile = raw["profile"];
  const workflow = raw["workflow"];
  if (!isRecord(profile) || !isRecord(workflow)) {
    throw new Error("Settings must contain 'profile' and 'workflow' objects.");
  }
  assertAllowedKeys(profile, ALLOWED_PROFILE_KEYS, "profile");
  assertAllowedKeys(workflow, ALLOWED_WORKFLOW_KEYS, "workflow");

  const gitFinish = workflow["git_finish_policy"];
  if (!isRecord(gitFinish)) {
    throw new Error("Settings workflow must contain 'git_finish_policy'.");
  }
  assertAllowedKeys(gitFinish, ALLOWED_GIT_FINISH_KEYS, "workflow.git_finish_policy");

  const persona = profile["persona"];
  if (typeof persona !== "string" || !VALID_PERSONAS.has(persona as PersonaLevel)) {
    throw new Error(`Invalid persona: '${String(persona)}'. Expected 'non_developer' or 'developer'.`);
  }
  const explanationStyle = profile["explanation_style"];
  if (
    typeof explanationStyle !== "string" ||
    !VALID_EXPLANATION_STYLES.has(explanationStyle as ExplanationStyle)
  ) {
    throw new Error(`Invalid explanation_style: '${String(explanationStyle)}'.`);
  }
  const questionStyle = profile["question_style"];
  if (
    typeof questionStyle !== "string" ||
    !VALID_QUESTION_STYLES.has(questionStyle as QuestionStyle)
  ) {
    throw new Error(
      `Invalid question_style: '${String(questionStyle)}'. Expected 'grouped' or 'one_by_one'.`,
    );
  }
  const languageRaw = profile["language"];
  const language = typeof languageRaw === "string" ? languageRaw.trim() : "";
  if (!language || language.length > 32) {
    throw new Error(`Invalid language tag: '${String(languageRaw)}'.`);
  }
  const autonomyLevel = workflow["autonomy_level"];
  if (
    typeof autonomyLevel !== "string" ||
    !VALID_AUTONOMY_LEVELS.has(autonomyLevel as AutonomyLevel)
  ) {
    throw new Error(`Invalid autonomy_level: '${String(autonomyLevel)}'.`);
  }
  const branchStrategy = gitFinish["branch_strategy"];
  if (
    typeof branchStrategy !== "string" ||
    !VALID_BRANCH_STRATEGIES.has(branchStrategy as BranchStrategy)
  ) {
    throw new Error(`Invalid branch_strategy: '${String(branchStrategy)}'.`);
  }

  return {
    schema_version: "1.0",
    onboarding_completed: raw["onboarding_completed"] === true,
    profile: {
      persona: persona as PersonaLevel,
      language,
      explanation_style: explanationStyle as ExplanationStyle,
      question_style: questionStyle as QuestionStyle,
    },
    workflow: {
      autonomy_level: autonomyLevel as AutonomyLevel,
      git_finish_policy: {
        branch_strategy: branchStrategy as BranchStrategy,
        push_on_finish: gitFinish["push_on_finish"] === true,
      },
    },
  };
}

export async function loadSettings(globalPaths: AmoraGlobalPaths): Promise<AmoraSettings> {
  const existing = await readJsonIfExists<unknown>(globalPaths.settingsFile);
  if (existing === null) {
    return createDefaultSettings();
  }
  return validateSettings(existing);
}

export async function updateSettings(
  globalPaths: AmoraGlobalPaths,
  patch: SettingsPatch,
): Promise<AmoraSettings> {
  const rawPatch: unknown = patch;
  if (!isRecord(rawPatch)) {
    throw new Error("Settings patch must be a JSON object.");
  }
  assertAllowedKeys(rawPatch, ALLOWED_PATCH_TOP_KEYS, "root");
  const rawProfile: unknown = rawPatch["profile"];
  if (rawProfile !== undefined) {
    if (!isRecord(rawProfile)) {
      throw new Error("Settings patch 'profile' must be an object.");
    }
    assertAllowedKeys(rawProfile, ALLOWED_PROFILE_KEYS, "profile");
  }
  const rawWorkflow: unknown = rawPatch["workflow"];
  if (rawWorkflow !== undefined) {
    if (!isRecord(rawWorkflow)) {
      throw new Error("Settings patch 'workflow' must be an object.");
    }
    assertAllowedKeys(rawWorkflow, ALLOWED_WORKFLOW_KEYS, "workflow");
    const rawGitFinish: unknown = rawWorkflow["git_finish_policy"];
    if (rawGitFinish !== undefined) {
      if (!isRecord(rawGitFinish)) {
        throw new Error("Settings patch 'workflow.git_finish_policy' must be an object.");
      }
      assertAllowedKeys(rawGitFinish, ALLOWED_GIT_FINISH_KEYS, "workflow.git_finish_policy");
    }
  }

  const lockDir = path.join(globalPaths.locksDir, "settings.lock");
  return withFileLock(lockDir, async () => {
    const current = await loadSettings(globalPaths);
    const merged: AmoraSettings = {
      schema_version: "1.0",
      onboarding_completed: patch.onboarding_completed ?? current.onboarding_completed,
      profile: {
        persona: patch.profile?.persona ?? current.profile.persona,
        language: patch.profile?.language ?? current.profile.language,
        explanation_style: patch.profile?.explanation_style ?? current.profile.explanation_style,
        question_style: patch.profile?.question_style ?? current.profile.question_style,
      },
      workflow: {
        autonomy_level: patch.workflow?.autonomy_level ?? current.workflow.autonomy_level,
        git_finish_policy: {
          branch_strategy:
            patch.workflow?.git_finish_policy?.branch_strategy ??
            current.workflow.git_finish_policy.branch_strategy,
          push_on_finish:
            patch.workflow?.git_finish_policy?.push_on_finish ??
            current.workflow.git_finish_policy.push_on_finish,
        },
      },
    };
    const validated = validateSettings(merged);
    await writeJsonAtomic(globalPaths.settingsFile, validated);
    return validated;
  });
}

export async function resetSettings(
  globalPaths: AmoraGlobalPaths,
  options: { readonly keepOnboardingCompleted?: boolean } = {},
): Promise<AmoraSettings> {
  const lockDir = path.join(globalPaths.locksDir, "settings.lock");
  return withFileLock(lockDir, async () => {
    const current = await loadSettings(globalPaths).catch(() => createDefaultSettings());
    const defaults = createDefaultSettings();
    const next: AmoraSettings = {
      ...defaults,
      onboarding_completed:
        options.keepOnboardingCompleted === true ? current.onboarding_completed : false,
    };
    await writeJsonAtomic(globalPaths.settingsFile, next);
    return next;
  });
}
