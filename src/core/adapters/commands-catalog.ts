export interface CanonicalCommandSpec {
  readonly id: string;
  readonly summary: string;
}

/**
 * The ONLY 8 entrypoints Amora is permitted to register in AI assistants.
 * Internal engineering guides, brand identity, and the embedded skill-architect
 * engine are NEVER registered or exposed for direct invocation.
 */
export const CANONICAL_COMMANDS: readonly CanonicalCommandSpec[] = [
  {
    id: "amora",
    summary: "Show read-only project status, backlog counts, active sessions, or recent projects.",
  },
  {
    id: "amora-config",
    summary: "View or update global preferences across all projects and AI assistants.",
  },
  {
    id: "amora-project",
    summary: "Start a new software project from scratch or safely adapt an existing repository.",
  },
  {
    id: "amora-backlog",
    summary: "List, add, edit, remove, or start work on planned features, technical tasks, and fixes.",
  },
  {
    id: "amora-work",
    summary: "Build, change, or remove a feature, run a technical task, or diagnose and fix a bug.",
  },
  {
    id: "amora-session",
    summary: "Resume or delete an active work session seamlessly across any AI assistant.",
  },
  {
    id: "amora-update",
    summary: "Review project stack versions, apply stable updates, and refresh technical references.",
  },
  {
    id: "amora-audit",
    summary: "Run a read-only technical audit to find bugs and improvements for the backlog.",
  },
];

export const CANONICAL_COMMAND_IDS: ReadonlySet<string> = new Set(
  CANONICAL_COMMANDS.map((cmd) => cmd.id),
);
