import fs from "node:fs/promises";
import path from "node:path";
import type { BacklogFixSeverity, BacklogKind } from "../../shared/types.js";
import { writeFileAtomic } from "../fs-atomic.js";
import { generateShortId, toSlug } from "../ids.js";
import { assertPathWithinRoot, getProjectPaths, type AmoraGlobalPaths } from "../paths.js";
import { reconcileProjects } from "../projects.js";
import { sanitizeText } from "../security/sanitizer.js";

export interface BacklogItem {
  readonly id: string;
  readonly kind: BacklogKind;
  readonly title: string;
  readonly slug: string;
  readonly severity?: BacklogFixSeverity;
  readonly source_command: string;
  readonly created_at: string;
  readonly updated_at: string;
  readonly file_path: string;
  readonly body: string;
}

export interface GlobalBacklogItemSummary extends BacklogItem {
  readonly project_id: string;
  readonly project_name: string;
  readonly repo_root: string;
}

export interface BacklogCounts {
  readonly features: number;
  readonly tasks: number;
  readonly fixes: number;
  readonly fixes_high: number;
}

export interface CreateBacklogItemInput {
  readonly kind: BacklogKind;
  readonly title: string;
  readonly body: string;
  readonly source_command: string;
  readonly severity?: BacklogFixSeverity;
}

export interface UpdateBacklogItemPatch {
  readonly title?: string;
  readonly body?: string;
  readonly severity?: BacklogFixSeverity;
  readonly new_kind?: BacklogKind;
}

const VALID_KINDS = new Set<BacklogKind>(["feature", "task", "fix"]);

const SEVERITY_RANK: Readonly<Record<BacklogFixSeverity, number>> = {
  high: 0,
  medium: 1,
  low: 2,
};

const VALID_FIX_SEVERITIES = new Set<BacklogFixSeverity>(["high", "medium", "low"]);

function assertValidKind(kind: string): BacklogKind {
  if (!VALID_KINDS.has(kind as BacklogKind)) {
    throw new Error(`Invalid backlog kind '${kind}'. Expected 'feature', 'task', or 'fix'.`);
  }
  return kind as BacklogKind;
}

function getKindDir(repoRoot: string, kind: BacklogKind): string {
  const paths = getProjectPaths(repoRoot);
  if (kind === "feature") {
    return paths.backlogFeaturesDir;
  }
  if (kind === "task") {
    return paths.backlogTasksDir;
  }
  return paths.backlogFixesDir;
}

function serializeBacklogMarkdown(item: Omit<BacklogItem, "file_path">): string {
  const lines = [
    "---",
    `id: ${item.id}`,
    `kind: ${item.kind}`,
    `title: ${JSON.stringify(item.title)}`,
  ];
  if (item.kind === "fix") {
    lines.push(`severity: ${item.severity ?? "medium"}`);
  }
  lines.push(`source_command: ${item.source_command}`);
  lines.push(`created_at: ${item.created_at}`);
  lines.push(`updated_at: ${item.updated_at}`);
  lines.push("---", "", `# ${item.title}`, "", item.body.trim(), "");
  return lines.join("\n");
}

function parseFrontmatter(raw: string): {
  readonly meta: Record<string, string>;
  readonly body: string;
} {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { meta: {}, body: normalized.trim() };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { meta: {}, body: normalized.trim() };
  }
  const header = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).trim();
  const meta: Record<string, string> = {};
  for (const line of header.split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) {
      continue;
    }
    const key = line.slice(0, colon).trim();
    let val = line.slice(colon + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) {
      try {
        val = JSON.parse(val) as string;
      } catch {
        // Keep raw value if JSON parsing fails
      }
    }
    meta[key] = val;
  }
  return { meta, body };
}

export async function createBacklogItem(
  repoRoot: string,
  input: CreateBacklogItemInput,
): Promise<BacklogItem> {
  const kind = assertValidKind(input.kind);
  const dir = getKindDir(repoRoot, kind);
  await fs.mkdir(dir, { recursive: true });

  const sanitizedTitle = sanitizeText(input.title.trim()).text;
  const sanitizedBody = sanitizeText(input.body.trim()).text;
  const sanitizedSource = sanitizeText(input.source_command.trim()).text.replace(/[\r\n]+/g, " ");
  if (!sanitizedTitle) {
    throw new Error("Backlog item title cannot be empty.");
  }

  let severity: BacklogFixSeverity | undefined;
  if (kind === "fix") {
    severity = input.severity ?? "medium";
    if (!VALID_FIX_SEVERITIES.has(severity)) {
      throw new Error(`Invalid fix severity: '${severity}'. Expected 'high', 'medium', or 'low'.`);
    }
  } else if (input.severity !== undefined) {
    throw new Error(
      `Severity is only valid for 'fix' backlog items; '${kind}' items do not have severity.`,
    );
  }

  const existingFiles = new Set(await fs.readdir(dir));
  let id = generateShortId(4);
  const slug = toSlug(sanitizedTitle, 48);
  let filename = `${id}-${slug}.md`;
  let attempts = 0;
  while (existingFiles.has(filename) && attempts < 20) {
    id = generateShortId(4);
    filename = `${id}-${slug}.md`;
    attempts += 1;
  }

  const filePath = assertPathWithinRoot(dir, path.join(dir, filename));
  const now = new Date().toISOString();
  const baseItem: Omit<BacklogItem, "file_path"> = {
    id,
    kind,
    title: sanitizedTitle,
    slug,
    ...(severity !== undefined ? { severity } : {}),
    source_command: sanitizedSource || "manual",
    created_at: now,
    updated_at: now,
    body: sanitizedBody,
  };

  await writeFileAtomic(filePath, serializeBacklogMarkdown(baseItem));
  return { ...baseItem, file_path: filePath };
}

export async function listBacklogItems(
  repoRoot: string,
  kindInput: BacklogKind,
): Promise<readonly BacklogItem[]> {
  const kind = assertValidKind(kindInput);
  const dir = getKindDir(repoRoot, kind);
  let files: readonly string[];
  try {
    files = (await fs.readdir(dir)).filter((f) => f.endsWith(".md")).sort();
  } catch {
    return [];
  }

  const items: BacklogItem[] = [];
  for (const filename of files) {
    const filePath = assertPathWithinRoot(dir, path.join(dir, filename));
    const [raw, stat] = await Promise.all([fs.readFile(filePath, "utf8"), fs.stat(filePath)]);
    const { meta, body } = parseFrontmatter(raw);
    const stem = filename.slice(0, -3);
    const dashIdx = stem.indexOf("-");
    const fallbackId = dashIdx > 0 ? stem.slice(0, dashIdx) : stem;
    const fallbackSlug = dashIdx > 0 ? stem.slice(dashIdx + 1) : stem;
    const rawSeverity = meta["severity"] as BacklogFixSeverity | undefined;
    const severity =
      kind === "fix"
        ? rawSeverity && VALID_FIX_SEVERITIES.has(rawSeverity)
          ? rawSeverity
          : "medium"
        : undefined;
    const createdAt = meta["created_at"] ?? stat.mtime.toISOString();
    const updatedAt = meta["updated_at"] ?? createdAt;

    items.push({
      id: meta["id"] ?? fallbackId,
      kind,
      title: meta["title"] ?? fallbackSlug,
      slug: fallbackSlug,
      ...(severity !== undefined ? { severity } : {}),
      source_command: meta["source_command"] ?? "unknown",
      created_at: createdAt,
      updated_at: updatedAt,
      file_path: filePath,
      body,
    });
  }

  if (kind === "fix") {
    items.sort((a, b) => {
      const rankDiff =
        SEVERITY_RANK[a.severity ?? "medium"] - SEVERITY_RANK[b.severity ?? "medium"];
      if (rankDiff !== 0) {
        return rankDiff;
      }
      return b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id);
    });
  } else {
    items.sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id));
  }

  return items;
}

export async function listAllBacklogItems(
  repoRoot: string,
  limit?: number,
): Promise<readonly BacklogItem[]> {
  const [features, tasks, fixes] = await Promise.all([
    listBacklogItems(repoRoot, "feature"),
    listBacklogItems(repoRoot, "task"),
    listBacklogItems(repoRoot, "fix"),
  ]);
  const combined = [...features, ...tasks, ...fixes].sort(
    (a, b) => b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id),
  );
  return limit !== undefined ? combined.slice(0, Math.max(1, limit)) : combined;
}

export async function listRecentGlobalBacklog(
  globalPaths: AmoraGlobalPaths,
  limit = 5,
): Promise<readonly GlobalBacklogItemSummary[]> {
  const { active } = await reconcileProjects(globalPaths, false);
  const all: GlobalBacklogItemSummary[] = [];
  for (const proj of active) {
    const items = await listAllBacklogItems(proj.repo_root);
    for (const item of items) {
      all.push({
        ...item,
        project_id: proj.project_id,
        project_name: proj.name,
        repo_root: proj.repo_root,
      });
    }
  }
  all.sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id));
  return all.slice(0, Math.max(1, limit));
}

export async function getBacklogCounts(repoRoot: string): Promise<BacklogCounts> {
  const [features, tasks, fixes] = await Promise.all([
    listBacklogItems(repoRoot, "feature"),
    listBacklogItems(repoRoot, "task"),
    listBacklogItems(repoRoot, "fix"),
  ]);
  return {
    features: features.length,
    tasks: tasks.length,
    fixes: fixes.length,
    fixes_high: fixes.filter((item) => item.severity === "high").length,
  };
}

export async function getBacklogItemById(
  repoRoot: string,
  kind: BacklogKind,
  id: string,
): Promise<BacklogItem | null> {
  const items = await listBacklogItems(repoRoot, kind);
  return items.find((item) => item.id === id) ?? null;
}

export async function updateBacklogItem(
  repoRoot: string,
  kindInput: BacklogKind,
  id: string,
  patch: UpdateBacklogItemPatch,
): Promise<BacklogItem> {
  const currentKind = assertValidKind(kindInput);
  const existing = await getBacklogItemById(repoRoot, currentKind, id);
  if (!existing) {
    throw new Error(`Backlog item '${id}' (${currentKind}) not found.`);
  }

  const nextKind = patch.new_kind !== undefined ? assertValidKind(patch.new_kind) : currentKind;
  const nextTitle =
    patch.title !== undefined ? sanitizeText(patch.title.trim()).text : existing.title;
  if (!nextTitle) {
    throw new Error("Backlog item title cannot be empty.");
  }

  // Strip leading "# <oldTitle>" heading if reading back from stored body
  const stripHeading = (rawBody: string): string => {
    const lines = rawBody.replace(/\r\n/g, "\n").split("\n");
    if (lines[0]?.startsWith("# ")) {
      return lines.slice(1).join("\n").trim();
    }
    return rawBody.trim();
  };
  const nextBody =
    patch.body !== undefined ? sanitizeText(patch.body.trim()).text : stripHeading(existing.body);

  let nextSeverity: BacklogFixSeverity | undefined;
  if (nextKind === "fix") {
    nextSeverity = patch.severity ?? existing.severity ?? "medium";
    if (!VALID_FIX_SEVERITIES.has(nextSeverity)) {
      throw new Error(
        `Invalid fix severity: '${nextSeverity}'. Expected 'high', 'medium', or 'low'.`,
      );
    }
  } else if (patch.severity !== undefined) {
    throw new Error(
      `Severity is only valid for 'fix' backlog items; '${nextKind}' items do not have severity.`,
    );
  }

  const nextDir = getKindDir(repoRoot, nextKind);
  await fs.mkdir(nextDir, { recursive: true });
  const nextSlug = toSlug(nextTitle, 48);
  const nextFilePath = assertPathWithinRoot(nextDir, path.join(nextDir, `${existing.id}-${nextSlug}.md`));
  const now = new Date().toISOString();

  const updatedBase: Omit<BacklogItem, "file_path"> = {
    id: existing.id,
    kind: nextKind,
    title: nextTitle,
    slug: nextSlug,
    ...(nextSeverity !== undefined ? { severity: nextSeverity } : {}),
    source_command: existing.source_command,
    created_at: existing.created_at,
    updated_at: now,
    body: nextBody,
  };

  await writeFileAtomic(nextFilePath, serializeBacklogMarkdown(updatedBase));
  if (path.resolve(nextFilePath) !== path.resolve(existing.file_path)) {
    await fs.rm(existing.file_path, { force: true });
  }
  return { ...updatedBase, file_path: nextFilePath };
}

export async function deleteBacklogItem(
  repoRoot: string,
  kind: BacklogKind,
  id: string,
): Promise<boolean> {
  const item = await getBacklogItemById(repoRoot, kind, id);
  if (!item) {
    return false;
  }
  await fs.rm(item.file_path, { force: true });
  return true;
}
