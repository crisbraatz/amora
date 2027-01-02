export type PersonaLevel = "non_developer" | "developer";

export type ExplanationStyle = "concise" | "balanced" | "teaching";

export type QuestionStyle = "grouped" | "one_by_one";

export type AutonomyLevel = "guided" | "balanced" | "autonomous";

export type BranchStrategy = "feature_branch" | "merge_to_base";

export type WarningPolicy = "strict_zero" | "no_new_warnings";

export type GitRemoteProvider = "github" | "gitlab" | "none";

export type ProjectSurface =
  | "web"
  | "mobile-native"
  | "desktop"
  | "cli"
  | "script"
  | "api"
  | "library";

export type UiReviewMode = "none" | "snapshots" | "live_preview";

export type BacklogKind = "feature" | "task" | "fix";

export type BacklogFixSeverity = "high" | "medium" | "low";

export type SessionCommandType = "project" | "work" | "update" | "audit";

export type SessionState =
  | "INIT"
  | "INTERVIEW"
  | "STACK_CURATION"
  | "PLAN_DRAFT"
  | "PLAN_APPROVED"
  | "EXECUTING"
  | "VERIFYING"
  | "UI_REVIEW"
  | "L3_SYNC"
  | "COMPLETED"
  | "PAUSED"
  | "CANCELLED";

export type AdapterId =
  | "claude"
  | "codex"
  | "antigravity"
  | "cursor"
  | "windsurf"
  | "opencode"
  | "copilot"
  | "roo"
  | "cline";

export interface GitFinishPolicy {
  readonly branch_strategy: BranchStrategy;
  readonly push_on_finish: boolean;
}

export interface ProfileSettings {
  readonly persona: PersonaLevel;
  readonly language: string;
  readonly explanation_style: ExplanationStyle;
  readonly question_style: QuestionStyle;
}

export interface WorkflowSettings {
  readonly autonomy_level: AutonomyLevel;
  readonly git_finish_policy: GitFinishPolicy;
}

export interface AmoraSettings {
  readonly schema_version: "1.0";
  readonly onboarding_completed: boolean;
  readonly profile: ProfileSettings;
  readonly workflow: WorkflowSettings;
}

export interface SessionClaim {
  readonly owner_harness: AdapterId | "unknown";
  readonly claim_token: string;
  readonly claimed_at: string;
  readonly status: "active" | "released";
}

export interface AcceptanceCriterion {
  readonly id: string;
  readonly given: string;
  readonly when: string;
  readonly then: string;
  readonly verdict: "pending" | "verified" | "failed";
  readonly evidence?: string;
}

export interface SessionTask {
  readonly id: string;
  readonly title: string;
  readonly wave: number;
  readonly scope_files: readonly string[];
  readonly skills_needed: readonly string[];
  readonly depends_on: readonly string[];
  readonly acceptance_criteria: readonly AcceptanceCriterion[];
  readonly verification_command?: string;
  readonly status: "pending" | "in_progress" | "verified" | "failed";
}

export interface SessionRecord {
  readonly schema_version: "1.0";
  readonly session_id: string;
  readonly project_id: string;
  readonly project_root: string;
  readonly command: SessionCommandType;
  readonly work_kind?: BacklogKind;
  readonly title?: string;
  readonly slug: string;
  readonly state: SessionState;
  readonly base_branch: string;
  readonly feature_branch?: string;
  readonly worktree_path?: string;
  readonly ui_review_mode: UiReviewMode;
  readonly backlog_item_id?: string;
  readonly claim: SessionClaim;
  readonly checkpoint_count: number;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ProjectManifest {
  readonly schema_version: "1.0";
  readonly project_id: string;
  readonly name: string;
  readonly summary?: string;
  readonly surfaces: readonly ProjectSurface[];
  readonly stack: Readonly<Record<string, string>>;
  readonly warnings_as_errors: boolean;
  readonly warning_policy?: WarningPolicy;
  readonly lts_sts_only: boolean;
  readonly legacy_versions?: boolean;
  readonly git_remote_provider?: GitRemoteProvider;
  readonly last_dependency_update_at?: string | null;
  readonly level2_skills: readonly string[];
  readonly created_at: string;
  readonly updated_at: string;
}

export interface SemVer {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: string | null;
  readonly build: string | null;
  readonly raw: string;
}
