import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { sha256File, sha256String } from "../../shared/hash.js";
import type { AdapterId } from "../../shared/types.js";
import { readJsonIfExists, withFileLock, writeFileAtomic, writeJsonAtomic } from "../fs-atomic.js";
import { assertPathWithinRoot, type AmoraGlobalPaths } from "../paths.js";
import type { AdapterReconcileSummary } from "../preflight.js";
import { CANONICAL_COMMANDS, type CanonicalCommandSpec } from "./commands-catalog.js";
import {
  ADAPTER_PROVIDERS,
  detectAllAdapters,
  type AdapterDetectionOptions,
  type AdapterProviderSpec,
} from "./providers.js";

export interface ManagedAdapterFile {
  readonly command_id: string;
  readonly path: string;
  readonly sha256: string;
}

export interface LinkedAdapterEntry {
  readonly id: AdapterId;
  readonly display_name: string;
  readonly target_dir: string;
  readonly format: AdapterProviderSpec["format"];
  readonly had_install_signal?: boolean;
  readonly linked_at: string;
  readonly updated_at: string;
  readonly files: readonly ManagedAdapterFile[];
}

export interface AdaptersRegistry {
  readonly schema_version: "1.0";
  readonly adapters: readonly LinkedAdapterEntry[];
}

export interface ReconcileAdaptersOptions {
  readonly homeDir?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  readonly commandsSourceDir?: string;
  readonly skipSystemAppProbe?: boolean;
}

function emptyRegistry(): AdaptersRegistry {
  return { schema_version: "1.0", adapters: [] };
}

export async function loadAdaptersRegistry(globalPaths: AmoraGlobalPaths): Promise<AdaptersRegistry> {
  const existing = await readJsonIfExists<AdaptersRegistry>(globalPaths.adaptersFile);
  if (existing?.schema_version === "1.0" && Array.isArray(existing.adapters)) {
    return existing;
  }
  return emptyRegistry();
}

async function resolveCommandsSourceDir(
  globalPaths: AmoraGlobalPaths,
  overrideDir?: string,
): Promise<string | null> {
  const candidates = [
    ...(overrideDir ? [path.resolve(overrideDir)] : []),
    globalPaths.commandsDir,
    path.resolve(import.meta.dirname, "../../../../content/commands"),
  ];
  for (const dir of candidates) {
    try {
      const stat = await fs.stat(dir);
      if (stat.isDirectory()) {
        return dir;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function renderDefaultCommandBody(cmd: CanonicalCommandSpec): string {
  return [
    `# /${cmd.id}`,
    "",
    cmd.summary,
    "",
    "Run `amora-core preflight` first, load only the Amora protocol and surface-selected Level 1/2/3 skills resolved by `amora-core`, and obey strict single-command scope (never auto-dispatch another `/amora*` command).",
    "",
  ].join("\n");
}

function renderEntrypointContent(
  cmd: CanonicalCommandSpec,
  rawCommandMarkdown: string | null,
  format: AdapterProviderSpec["format"],
): string {
  const trimmedRaw = rawCommandMarkdown?.trim();
  const body = (trimmedRaw && trimmedRaw.length > 0 ? trimmedRaw : renderDefaultCommandBody(cmd)).replace(/\r\n/g, "\n");
  const hasFrontmatter = body.startsWith("---\n");

  if (format === "skill_entrypoint_md") {
    if (hasFrontmatter) {
      return `${body}\n`;
    }
    return [
      "---",
      `name: ${cmd.id}`,
      `description: ${JSON.stringify(`Explicit entrypoint for /${cmd.id}. ${cmd.summary}`)}`,
      "---",
      "",
      body,
      "",
    ].join("\n");
  }

  return `${body}\n`;
}

function computeEntrypointPath(
  provider: AdapterProviderSpec,
  targetDir: string,
  commandId: string,
): string {
  if (provider.format === "skill_entrypoint_md") {
    return assertPathWithinRoot(targetDir, path.join(targetDir, commandId, "SKILL.md"));
  }
  return assertPathWithinRoot(targetDir, path.join(targetDir, `${commandId}.md`));
}

async function loadCanonicalCommandPayloads(
  sourceDir: string | null,
): Promise<ReadonlyMap<string, string | null>> {
  const map = new Map<string, string | null>();
  for (const cmd of CANONICAL_COMMANDS) {
    if (!sourceDir) {
      map.set(cmd.id, null);
      continue;
    }
    const candidate = path.join(sourceDir, `${cmd.id}.md`);
    try {
      const raw = await fs.readFile(candidate, "utf8");
      map.set(cmd.id, raw);
    } catch {
      map.set(cmd.id, null);
    }
  }
  return map;
}

async function removeManagedFiles(entry: LinkedAdapterEntry): Promise<void> {
  for (const file of entry.files) {
    await fs.rm(file.path, { force: true }).catch(() => undefined);
    if (entry.format === "skill_entrypoint_md") {
      const cmdDir = path.dirname(file.path);
      try {
        const remaining = await fs.readdir(cmdDir);
        if (remaining.length === 0) {
          await fs.rmdir(cmdDir);
        }
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

export async function reconcileAdapters(
  globalPaths: AmoraGlobalPaths,
  options: ReconcileAdaptersOptions = {},
): Promise<AdapterReconcileSummary> {
  const homeDir = path.resolve(options.homeDir ?? os.homedir());
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;
  const lockDir = path.join(globalPaths.locksDir, "adapters.lock");

  return withFileLock(lockDir, async () => {
    const registry = await loadAdaptersRegistry(globalPaths);
    const existingById = new Map<AdapterId, LinkedAdapterEntry>(
      registry.adapters.map((entry) => [entry.id, entry]),
    );

    const managedFilesByAdapter = new Map<AdapterId, ReadonlySet<string>>();
    const previouslyHadInstallSignal = new Set<AdapterId>();
    for (const entry of registry.adapters) {
      managedFilesByAdapter.set(
        entry.id,
        new Set(entry.files.map((file) => path.resolve(file.path))),
      );
      if (entry.had_install_signal) {
        previouslyHadInstallSignal.add(entry.id);
      }
    }

    const detectOptions: AdapterDetectionOptions = {
      homeDir,
      env,
      platform,
      managedFilesByAdapter,
      previouslyHadInstallSignal,
      ...(options.skipSystemAppProbe !== undefined
        ? { skipSystemAppProbe: options.skipSystemAppProbe }
        : {}),
    };
    const detected = await detectAllAdapters(detectOptions);
    const sourceDir = await resolveCommandsSourceDir(globalPaths, options.commandsSourceDir);
    const commandPayloads = await loadCanonicalCommandPayloads(sourceDir);
    const missingCanonicalSources = sourceDir === null;

    const added: string[] = [];
    const repaired: string[] = [];
    const removed: string[] = [];
    const healthy: string[] = [];
    const nextEntries: LinkedAdapterEntry[] = [];
    const now = new Date().toISOString();

    for (const det of detected) {
      const provider = ADAPTER_PROVIDERS.find((p) => p.id === det.id);
      if (!provider) {
        continue;
      }
      const prev = existingById.get(det.id);

      if (!det.installed) {
        if (prev) {
          await removeManagedFiles(prev);
          removed.push(det.id);
        }
        continue;
      }

      const desiredFiles: ManagedAdapterFile[] = [];
      const desiredPathSet = new Set<string>();
      let needsWrite = prev?.files.length !== CANONICAL_COMMANDS.length;

      for (const cmd of CANONICAL_COMMANDS) {
        const rawPayload = commandPayloads.get(cmd.id) ?? null;
        const filePath = computeEntrypointPath(provider, det.targetDir, cmd.id);
        const normalizedPath = platform === "win32" ? filePath.toLowerCase() : filePath;
        desiredPathSet.add(normalizedPath);

        let actualSha: string | null;
        try {
          actualSha = await sha256File(filePath);
        } catch {
          actualSha = null;
        }

        // Never overwrite an existing healthy entrypoint with a 1-line fallback stub if commandsSourceDir disappeared
        if (missingCanonicalSources && rawPayload === null && actualSha !== null) {
          desiredFiles.push({
            command_id: cmd.id,
            path: filePath,
            sha256: actualSha,
          });
          continue;
        }

        const expectedContent = renderEntrypointContent(cmd, rawPayload, provider.format);
        const expectedSha = sha256String(expectedContent);
        desiredFiles.push({
          command_id: cmd.id,
          path: filePath,
          sha256: expectedSha,
        });

        if (actualSha !== expectedSha) {
          await writeFileAtomic(filePath, expectedContent);
          needsWrite = true;
        }
      }

      // Remove any obsolete Amora-managed files from previous versions no longer in CANONICAL_COMMANDS
      if (prev) {
        const cleanedDirs = new Set<string>();
        for (const oldFile of prev.files) {
          const oldNorm = platform === "win32" ? oldFile.path.toLowerCase() : oldFile.path;
          if (!desiredPathSet.has(oldNorm)) {
            await fs.rm(oldFile.path, { force: true }).catch(() => undefined);
            cleanedDirs.add(path.dirname(oldFile.path));
            needsWrite = true;
          }
        }
        // Clean up empty obsolete directories left behind by skill folders or target_dir migrations (e.g. ~/.codex/prompts -> ~/.codex/skills)
        const targetNorm = platform === "win32" ? path.resolve(det.targetDir).toLowerCase() : path.resolve(det.targetDir);
        for (const oldDir of cleanedDirs) {
          const oldDirNorm = platform === "win32" ? path.resolve(oldDir).toLowerCase() : path.resolve(oldDir);
          if (oldDirNorm === targetNorm) {
            continue;
          }
          const remaining = await fs.readdir(oldDir).catch(() => ["keep"]);
          if (remaining.length === 0) {
            await fs.rmdir(oldDir).catch(() => undefined);
          }
        }
      }

      if (!prev) {
        added.push(det.id);
      } else if (needsWrite) {
        repaired.push(det.id);
      } else {
        healthy.push(det.id);
      }

      const hasInstallSignal =
        det.signals.binaryFound || det.signals.appFound || det.signals.extensionFound;
      nextEntries.push({
        id: det.id,
        display_name: det.displayName,
        target_dir: det.targetDir,
        format: provider.format,
        had_install_signal: hasInstallSignal || prev?.had_install_signal === true,
        linked_at: prev?.linked_at ?? now,
        updated_at: needsWrite ? now : (prev?.updated_at ?? now),
        files: desiredFiles,
      });
    }

    await writeJsonAtomic(globalPaths.adaptersFile, {
      schema_version: "1.0",
      adapters: nextEntries,
    } satisfies AdaptersRegistry);

    return { added, repaired, removed, healthy };
  });
}

/**
 * Removes ONLY Amora-managed command entrypoints from all linked AI assistants.
 * Never touches user configs, user skills, or any `<repo>/.amora/` project folder.
 */
export async function unlinkAllAdapters(
  globalPaths: AmoraGlobalPaths,
): Promise<readonly AdapterId[]> {
  const lockDir = path.join(globalPaths.locksDir, "adapters.lock");
  return withFileLock(lockDir, async () => {
    const registry = await loadAdaptersRegistry(globalPaths);
    const unlinked: AdapterId[] = [];
    for (const entry of registry.adapters) {
      await removeManagedFiles(entry);
      unlinked.push(entry.id);
    }
    await writeJsonAtomic(globalPaths.adaptersFile, emptyRegistry());
    return unlinked;
  });
}
