#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { render } from "ink";
import { createElement } from "react";
import type { ReconcileAdaptersOptions } from "../core/adapters/linker.js";
import type { CheckEnvironmentOptions } from "../core/env-check.js";
import { getGlobalPaths } from "../core/paths.js";
import { runPreflight } from "../core/preflight.js";
import { loadSettings } from "../core/settings.js";
import { getAmoraVersion } from "../shared/version.js";
import { collectDoctorData, type DoctorData } from "./doctor.js";
import { AmoraTuiApp } from "./tui/App.js";
import { getTuiStrings, resolveTuiLocale } from "./tui/i18n.js";
import { executeAmoraUninstall } from "./uninstall.js";
import { executeAmoraUpdate } from "./update.js";

const ENTER_ALT_SCREEN = "\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H";
const EXIT_ALT_SCREEN = "\x1b[?25h\x1b[?1049l";

export interface RunCliOptions {
  readonly amoraHome?: string;
  readonly homeDir?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  readonly currentVersion?: string;
  readonly fetchImpl?: typeof fetch;
  readonly envCheckOptions?: CheckEnvironmentOptions;
  readonly skipSystemAppProbe?: boolean;
  readonly commandsSourceDir?: string;
  readonly isTty?: boolean;
}

export interface CliResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

export async function runCli(
  argv: readonly string[],
  options: RunCliOptions = {},
): Promise<CliResult> {
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;
  const version = options.currentVersion ?? getAmoraVersion();
  const globalPaths = getGlobalPaths(options.amoraHome ?? env["AMORA_HOME"]);

  const settings = await loadSettings(globalPaths).catch(() => null);
  const preflight = await runPreflight(globalPaths, {
    currentVersion: version,
    ...(options.homeDir !== undefined ? { homeDir: options.homeDir } : {}),
    platform,
    env,
    ...(options.fetchImpl !== undefined ? { fetchImpl: options.fetchImpl } : {}),
    ...(options.skipSystemAppProbe !== undefined
      ? { skipSystemAppProbe: options.skipSystemAppProbe }
      : {}),
    ...(options.commandsSourceDir !== undefined
      ? { commandsSourceDir: options.commandsSourceDir }
      : {}),
  });

  const locale = resolveTuiLocale(settings?.profile.language, preflight.detected_os_locale);
  const strings = getTuiStrings(locale);

  if (argv.length > 0) {
    return {
      exitCode: 1,
      stdout: "",
      stderr: `${strings.noArgsNotice}\n`,
    };
  }

  const interactive = options.isTty ?? (process.stdout.isTTY && process.stdin.isTTY);
  if (!interactive) {
    return {
      exitCode: 0,
      stdout: `${strings.nonTtyNotice(version)}\n`,
      stderr: "",
    };
  }

  const adapterOptions: ReconcileAdaptersOptions = {
    ...(options.homeDir !== undefined ? { homeDir: options.homeDir } : {}),
    env,
    platform,
    ...(options.skipSystemAppProbe !== undefined
      ? { skipSystemAppProbe: options.skipSystemAppProbe }
      : {}),
    ...(options.commandsSourceDir !== undefined
      ? { commandsSourceDir: options.commandsSourceDir }
      : {}),
  };

  const loadDoctor = async (): Promise<DoctorData> => {
    const freshPreflight = await runPreflight(globalPaths, {
      currentVersion: version,
      ...(options.homeDir !== undefined ? { homeDir: options.homeDir } : {}),
      platform,
      env,
      ...(options.fetchImpl !== undefined ? { fetchImpl: options.fetchImpl } : {}),
      ...(options.skipSystemAppProbe !== undefined
        ? { skipSystemAppProbe: options.skipSystemAppProbe }
        : {}),
      ...(options.commandsSourceDir !== undefined
        ? { commandsSourceDir: options.commandsSourceDir }
        : {}),
    });
    return collectDoctorData(globalPaths, version, freshPreflight, options.envCheckOptions, {
      ...(options.homeDir !== undefined ? { homeDir: options.homeDir } : {}),
      platform,
    });
  };

  const initialData = await collectDoctorData(
    globalPaths,
    version,
    preflight,
    options.envCheckOptions,
    {
      ...(options.homeDir !== undefined ? { homeDir: options.homeDir } : {}),
      platform,
    },
  );

  let restored = false;
  const restoreScreen = (): void => {
    if (!restored) {
      restored = true;
      process.stdout.write(EXIT_ALT_SCREEN);
    }
  };

  const onSignal = (): void => {
    restoreScreen();
    process.exit(0);
  };

  process.stdout.write(ENTER_ALT_SCREEN);
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);

  try {
    const instance = render(
      createElement(AmoraTuiApp, {
        initialData,
        locale,
        env,
        services: {
          runDoctor: loadDoctor,
          runUpdate: () =>
            executeAmoraUpdate(globalPaths, {
              currentVersion: version,
              env,
              ...(options.fetchImpl !== undefined ? { fetchImpl: options.fetchImpl } : {}),
              ...(options.envCheckOptions !== undefined
                ? { envCheckOptions: options.envCheckOptions }
                : {}),
              adapterOptions,
            }),
          runUninstall: () =>
            executeAmoraUninstall(globalPaths, {
              ...(options.homeDir !== undefined ? { homeDir: options.homeDir } : {}),
              platform,
            }),
        },
      }),
      { exitOnCtrlC: true },
    );
    await instance.waitUntilExit();
  } finally {
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
    restoreScreen();
  }

  return { exitCode: 0, stdout: "", stderr: "" };
}

async function main(): Promise<void> {
  const result = await runCli(process.argv.slice(2));
  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  process.exitCode = result.exitCode;
}

function isCliEntrypoint(): boolean {
  if (process.argv[1] === undefined) {
    return false;
  }
  try {
    return pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;
  } catch {
    return pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
  }
}

if (isCliEntrypoint()) {
  void main();
}
