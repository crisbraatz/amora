import { Box, Text, useApp, useInput, useStdout } from "ink";
import { useCallback, useEffect, useState, type ReactElement } from "react";
import type { DoctorData } from "../doctor.js";
import type { UninstallResult } from "../uninstall.js";
import type { UpdateResult } from "../update.js";
import { getTuiStrings, type SupportedTuiLocale } from "./i18n.js";
import { createTuiPalette } from "./theme.js";

export interface TuiServices {
  readonly runDoctor: () => Promise<DoctorData>;
  readonly runUpdate: () => Promise<UpdateResult>;
  readonly runUninstall: () => Promise<UninstallResult>;
}

export interface AmoraTuiAppProps {
  readonly initialData: DoctorData;
  readonly locale: SupportedTuiLocale;
  readonly services: TuiServices;
  readonly env?: NodeJS.ProcessEnv;
  readonly initialTab?: number;
}

const TAB_COUNT = 4;

function readTerminalSize(stream: unknown): { readonly columns: number; readonly rows: number } {
  if (stream !== null && typeof stream === "object") {
    const rec = stream as { columns?: unknown; rows?: unknown };
    const cols = typeof rec.columns === "number" && rec.columns > 0 ? rec.columns : 100;
    const rws = typeof rec.rows === "number" && rec.rows > 0 ? rec.rows : 28;
    return { columns: cols, rows: rws };
  }
  return { columns: 100, rows: 28 };
}

function tc(color: string | undefined): { readonly color?: string } {
  return color !== undefined ? { color } : {};
}

function bc(borderColor: string | undefined): { readonly borderColor?: string } {
  return borderColor !== undefined ? { borderColor } : {};
}

export function AmoraTuiApp({
  initialData,
  locale,
  services,
  env,
  initialTab = 0,
}: AmoraTuiAppProps): ReactElement {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const strings = getTuiStrings(locale);
  const palette = createTuiPalette(env);

  const initialSize = readTerminalSize(stdout);
  const [columns, setColumns] = useState<number>(initialSize.columns);
  const [rows, setRows] = useState<number>(initialSize.rows);
  const [data, setData] = useState<DoctorData>(initialData);
  const [activeTab, setActiveTab] = useState<number>(
    Math.max(0, Math.min(initialTab, TAB_COUNT - 1)),
  );
  const [uninstallChoice, setUninstallChoice] = useState<0 | 1>(0);
  const [busy, setBusy] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [updateResult, setUpdateResult] = useState<UpdateResult | null>(null);
  const [uninstallResult, setUninstallResult] = useState<UninstallResult | null>(null);

  useEffect(() => {
    const onResize = (): void => {
      const next = readTerminalSize(stdout);
      setColumns(next.columns);
      setRows(next.rows);
    };
    const emitter = stdout as unknown as {
      on?: (ev: string, fn: () => void) => void;
      off?: (ev: string, fn: () => void) => void;
    };
    emitter.on?.("resize", onResize);
    return () => {
      emitter.off?.("resize", onResize);
    };
  }, [stdout]);

  const handleRunDoctor = useCallback(async (): Promise<void> => {
    setBusy(true);
    setStatusNotice(strings.doctor.runningMessage);
    try {
      const refreshed = await services.runDoctor();
      setData(refreshed);
      setStatusNotice(strings.doctor.rerunDoneMessage);
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [services, strings.doctor.rerunDoneMessage, strings.doctor.runningMessage]);

  const handleRunUpdate = useCallback(async (): Promise<void> => {
    setBusy(true);
    setStatusNotice(strings.update.workingMessage);
    try {
      const res = await services.runUpdate();
      setUpdateResult(res);
      setStatusNotice(strings.update.formatResult(res));
      if (res.status === "updated" || res.status === "up_to_date") {
        const refreshed = await services.runDoctor().catch(() => null);
        if (refreshed) {
          setData(refreshed);
        }
      }
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [services, strings.update]);

  const handleRunUninstall = useCallback(async (): Promise<void> => {
    setBusy(true);
    setStatusNotice(strings.uninstall.workingMessage);
    try {
      const res = await services.runUninstall();
      setUninstallResult(res);
      setStatusNotice(null);
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [services, strings.uninstall.workingMessage]);

  useInput((input, key) => {
    if (key.ctrl && input === "c") {
      exit();
      return;
    }

    if (uninstallResult !== null) {
      if (key.return || input.toLowerCase() === "q" || key.escape) {
        exit();
      }
      return;
    }

    if (busy) {
      return;
    }

    if (input.toLowerCase() === "q") {
      exit();
      return;
    }

    if (key.escape) {
      if (activeTab !== 0) {
        setActiveTab(0);
        setStatusNotice(null);
        setUninstallChoice(0);
      } else {
        exit();
      }
      return;
    }

    if (key.tab) {
      const delta = key.shift ? TAB_COUNT - 1 : 1;
      setActiveTab((prev) => (prev + delta) % TAB_COUNT);
      setStatusNotice(null);
      setUninstallChoice(0);
      return;
    }

    if (input === "1" || input === "2" || input === "3" || input === "4") {
      setActiveTab(Number(input) - 1);
      setStatusNotice(null);
      setUninstallChoice(0);
      return;
    }

    if (key.rightArrow) {
      if (activeTab === 3) {
        setUninstallChoice(1);
      } else {
        setActiveTab((prev) => (prev + 1) % TAB_COUNT);
        setStatusNotice(null);
      }
      return;
    }

    if (key.leftArrow) {
      if (activeTab === 3) {
        setUninstallChoice(0);
      } else {
        setActiveTab((prev) => (prev + TAB_COUNT - 1) % TAB_COUNT);
        setStatusNotice(null);
      }
      return;
    }

    if (activeTab === 1 && key.return) {
      void handleRunDoctor();
      return;
    }

    if (activeTab === 2 && key.return) {
      if (!data.update.blockedBySessions) {
        void handleRunUpdate();
      }
      return;
    }

    if (activeTab === 3 && key.return) {
      if (uninstallChoice === 0) {
        setActiveTab(0);
        setStatusNotice(null);
      } else {
        void handleRunUninstall();
      }
    }
  });

  const isWide = columns >= 88;

  const launcherLabel =
    data.launcher.status === "ok"
      ? `${strings.doctor.launcherOk} (${data.launcher.path})`
      : data.launcher.status === "repaired"
        ? `${strings.doctor.launcherRepaired} (${data.launcher.path})`
        : data.launcher.status === "missing"
          ? strings.doctor.launcherMissing
          : strings.doctor.launcherNotInstalled;

  const latestVersionLabel = data.update.available && data.update.latestVersion
    ? `v${data.update.latestVersion}`
    : `v${data.update.latestVersion ?? data.version} (${strings.update.upToDateBadge})`;

  return (
    <Box
      flexDirection="column"
      width={columns}
      minHeight={Math.max(18, rows - 1)}
      paddingX={1}
      paddingY={0}
      justifyContent="space-between"
    >
      <Box flexDirection="column" gap={1}>
        {/* Header */}
        <Box
          borderStyle="round"
          {...bc(palette.border)}
          paddingX={1}
          justifyContent="space-between"
        >
          <Box gap={1}>
            <Text bold {...tc(palette.brand)}>
              AMORA
            </Text>
            <Text {...tc(palette.muted)}>|</Text>
            <Text dimColor>{strings.tagline}</Text>
          </Box>
          <Text bold>v{data.version}</Text>
        </Box>

        {/* Tabs */}
        <Box gap={1} flexWrap="wrap">
          {strings.tabs.map((tabLabel, idx) => {
            const isActive = idx === activeTab;
            return (
              <Box
                key={tabLabel}
                borderStyle={isActive ? "round" : "single"}
                {...bc(isActive ? palette.activeBorder : palette.border)}
                paddingX={1}
              >
                <Text
                  bold={isActive}
                  {...tc(isActive ? palette.brand : palette.muted)}
                >
                  {isActive ? `> ${tabLabel}` : tabLabel}
                </Text>
              </Box>
            );
          })}
        </Box>

        {/* Tab 0: Overview */}
        {activeTab === 0 && (
          <Box flexDirection="column" gap={1}>
            {data.update.available && data.update.latestVersion && (
              <Box borderStyle="single" {...bc(palette.warn)} paddingX={1}>
                <Text {...tc(palette.warn)} bold>
                  {data.update.blockedBySessions
                    ? strings.overview.updateBlockedBanner(data.sessions.open)
                    : strings.overview.updateAvailableBanner(
                        data.version,
                        data.update.latestVersion,
                      )}
                </Text>
              </Box>
            )}

            <Box flexDirection={isWide ? "row" : "column"} gap={1}>
              <Box
                flexDirection="column"
                borderStyle="round"
                {...bc(palette.border)}
                paddingX={1}
                flexGrow={1}
                flexBasis={0}
              >
                <Text bold {...tc(palette.brand)}>
                  {strings.overview.dependenciesTitle}
                </Text>
                {data.tools.map((tool) => (
                  <Box key={tool.name} justifyContent="space-between" gap={2}>
                    <Box gap={1}>
                      <Text bold {...tc(tool.ok ? palette.ok : palette.danger)}>
                        {tool.ok ? strings.common.okBadge : strings.common.failBadge}
                      </Text>
                      <Text>{tool.name}</Text>
                    </Box>
                    <Text dimColor>
                      {tool.version ? `v${tool.version}` : strings.common.missing}
                    </Text>
                  </Box>
                ))}
              </Box>

              <Box
                flexDirection="column"
                borderStyle="round"
                {...bc(palette.border)}
                paddingX={1}
                flexGrow={1}
                flexBasis={0}
              >
                <Text bold {...tc(palette.brand)}>
                  {strings.overview.assistantsTitle}
                </Text>
                {data.connectedAdapters.length === 0 ? (
                  <Text dimColor>{strings.overview.noAssistants}</Text>
                ) : (
                  data.connectedAdapters.map((adapter) => (
                    <Box key={adapter.id} gap={1}>
                      <Text bold {...tc(palette.ok)}>
                        {strings.common.okBadge}
                      </Text>
                      <Text>{adapter.displayName}</Text>
                    </Box>
                  ))
                )}
                <Box marginTop={1} justifyContent="space-between" gap={2}>
                  <Text dimColor>
                    {strings.overview.activeReposLabel}: {String(data.repos.active)}
                  </Text>
                  <Text dimColor>
                    {strings.overview.openSessionsLabel}: {String(data.sessions.open)}
                  </Text>
                </Box>
              </Box>
            </Box>
          </Box>
        )}

        {/* Tab 1: Doctor */}
        {activeTab === 1 && (
          <Box flexDirection="column" gap={1}>
            <Box flexDirection={isWide ? "row" : "column"} gap={1}>
              <Box
                flexDirection="column"
                borderStyle="round"
                {...bc(palette.border)}
                paddingX={1}
                flexGrow={1}
                flexBasis={0}
              >
                <Text bold {...tc(palette.brand)}>
                  {strings.doctor.runtimesTitle}
                </Text>
                {data.tools.map((tool) => (
                  <Box key={tool.name} gap={1}>
                    <Text bold {...tc(tool.ok ? palette.ok : palette.danger)}>
                      {tool.ok ? strings.common.okBadge : strings.common.failBadge}
                    </Text>
                    <Text bold>{tool.name}:</Text>
                    <Text dimColor wrap="truncate-end">
                      {strings.doctor.formatToolStatus(tool)}
                    </Text>
                  </Box>
                ))}
                <Box marginTop={1} gap={1}>
                  <Text bold>{strings.doctor.launcherLabel}:</Text>
                  <Text dimColor wrap="truncate-end">
                    {launcherLabel}
                  </Text>
                </Box>
              </Box>

              <Box
                flexDirection="column"
                borderStyle="round"
                {...bc(palette.border)}
                paddingX={1}
                flexGrow={1}
                flexBasis={0}
              >
                <Text bold {...tc(palette.brand)}>
                  {strings.doctor.adaptersAndStateTitle}
                </Text>
                {data.adaptersDiff.added.length > 0 && (
                  <Text>
                    {strings.doctor.addedLabel}: {data.adaptersDiff.added.join(", ")}
                  </Text>
                )}
                {data.adaptersDiff.repaired.length > 0 && (
                  <Text {...tc(palette.warn)}>
                    {strings.doctor.repairedLabel}: {data.adaptersDiff.repaired.join(", ")}
                  </Text>
                )}
                {data.adaptersDiff.removed.length > 0 && (
                  <Text>
                    {strings.doctor.removedLabel}: {data.adaptersDiff.removed.join(", ")}
                  </Text>
                )}
                {data.adaptersDiff.healthy.length > 0 && (
                  <Text {...tc(palette.ok)}>
                    {strings.doctor.healthyLabel}: {data.adaptersDiff.healthy.join(", ")}
                  </Text>
                )}
                <Text>
                  {strings.doctor.reposLabel}:{" "}
                  {strings.doctor.reposSummary(data.repos.active, data.repos.missing)}
                </Text>
                <Text>
                  {strings.doctor.sessionsLabel}:{" "}
                  {strings.doctor.sessionsSummary(
                    data.sessions.open,
                    data.sessions.broken,
                    data.sessions.stale,
                  )}
                </Text>
                <Text>
                  {strings.doctor.orphanWorktreesLabel}: {String(data.orphanWorktreesPruned)}
                </Text>
                <Text dimColor wrap="truncate-end">
                  {strings.doctor.updateStatusLabel}:{" "}
                  {strings.doctor.formatUpdateStatus(data.version, data.update)}
                </Text>
              </Box>
            </Box>

            <Box
              flexDirection="column"
              borderStyle="round"
              {...bc(palette.activeBorder)}
              paddingX={1}
            >
              <Text bold {...tc(palette.brand)}>
                {strings.doctor.resultTitle}
              </Text>
              <Text bold {...tc(data.healthy ? palette.ok : palette.danger)}>
                {data.healthy ? strings.doctor.resultHealthy : strings.doctor.resultActionRequired}
              </Text>
              <Box marginTop={1}>
                <Text bold {...tc(palette.brand)}>
                  {busy ? strings.doctor.runningMessage : `> [${strings.doctor.rerunButton}]`}
                </Text>
              </Box>
            </Box>
          </Box>
        )}

        {/* Tab 2: Update */}
        {activeTab === 2 && (
          <Box flexDirection="column" gap={1}>
            <Box
              flexDirection="column"
              borderStyle="round"
              {...bc(data.update.blockedBySessions ? palette.warn : palette.activeBorder)}
              paddingX={1}
            >
              <Text bold {...tc(palette.brand)}>
                {data.update.blockedBySessions
                  ? strings.update.blockedTitle
                  : strings.update.title}
              </Text>
              <Box justifyContent="space-between" gap={2}>
                <Text>{strings.update.installedLabel}:</Text>
                <Text bold>v{data.version}</Text>
              </Box>
              <Box justifyContent="space-between" gap={2}>
                <Text>{strings.update.latestLabel}:</Text>
                <Text bold {...tc(data.update.available ? palette.warn : palette.ok)}>
                  {latestVersionLabel}
                </Text>
              </Box>
              <Box justifyContent="space-between" gap={2}>
                <Text>{strings.update.openSessionsLabel}:</Text>
                <Text {...tc(data.sessions.open > 0 ? palette.warn : palette.ok)}>
                  {data.sessions.open > 0
                    ? String(data.sessions.open)
                    : strings.update.safeToUpdate}
                </Text>
              </Box>

              {data.update.blockedBySessions ? (
                <Box marginTop={1}>
                  <Text {...tc(palette.warn)}>{strings.update.blockedHint}</Text>
                </Box>
              ) : (
                <Box marginTop={1}>
                  <Text bold {...tc(palette.brand)}>
                    {busy
                      ? strings.update.workingMessage
                      : `> [${
                          data.update.available && data.update.latestVersion
                            ? strings.update.updateNowButton(data.update.latestVersion)
                            : strings.update.checkNowButton
                        }]`}
                  </Text>
                </Box>
              )}

              {updateResult && updateResult.sharedOutdatedTools.length > 0 && (
                <Box flexDirection="column" marginTop={1}>
                  <Text {...tc(palette.warn)} bold>
                    {strings.update.sharedOutdatedTitle}
                  </Text>
                  {updateResult.sharedOutdatedTools.map((t) => (
                    <Text key={t.name} dimColor>
                      - {t.name}: {t.message}
                    </Text>
                  ))}
                </Box>
              )}
            </Box>
          </Box>
        )}

        {/* Tab 3: Uninstall */}
        {activeTab === 3 && (
          <Box flexDirection="column" gap={1}>
            {uninstallResult !== null ? (
              <Box
                flexDirection="column"
                borderStyle="round"
                {...bc(palette.ok)}
                paddingX={1}
              >
                <Text bold {...tc(palette.ok)}>
                  {strings.uninstall.doneTitle}
                </Text>
                <Text>
                  {strings.uninstall.doneRemovedDir}: {uninstallResult.removedRoot}
                </Text>
                <Text>
                  {strings.uninstall.doneUnlinked}:{" "}
                  {uninstallResult.unlinkedAdapters.length > 0
                    ? uninstallResult.unlinkedAdapters.join(", ")
                    : strings.common.none}
                </Text>
                <Text {...tc(palette.ok)}>{strings.uninstall.doneProjectsSafe}</Text>
                <Box marginTop={1}>
                  <Text bold {...tc(palette.brand)}>
                    {strings.uninstall.doneExitHint}
                  </Text>
                </Box>
              </Box>
            ) : (
              <>
                <Box
                  flexDirection="column"
                  borderStyle="round"
                  {...bc(palette.border)}
                  paddingX={1}
                >
                  <Text bold {...tc(palette.brand)}>
                    {strings.uninstall.scopeTitle}
                  </Text>
                  <Box gap={1}>
                    <Text bold {...tc(palette.danger)}>
                      {strings.uninstall.willRemoveLabel}:
                    </Text>
                    <Text>{strings.uninstall.willRemoveValue}</Text>
                  </Box>
                  <Box gap={1}>
                    <Text bold {...tc(palette.ok)}>
                      {strings.uninstall.neverTouchLabel}:
                    </Text>
                    <Text>{strings.uninstall.neverTouchValue}</Text>
                  </Box>
                </Box>

                <Box
                  flexDirection="column"
                  borderStyle="round"
                  {...bc(palette.activeBorder)}
                  paddingX={1}
                >
                  <Text bold {...tc(palette.brand)}>
                    {strings.uninstall.confirmTitle}
                  </Text>
                  <Text dimColor>{strings.uninstall.confirmPrompt}</Text>
                  <Box marginTop={1} gap={2}>
                    <Text
                      bold={uninstallChoice === 0}
                      {...tc(uninstallChoice === 0 ? palette.brand : palette.muted)}
                    >
                      {uninstallChoice === 0 ? "> " : "  "}[{strings.uninstall.cancelButton}]
                    </Text>
                    <Text
                      bold={uninstallChoice === 1}
                      {...tc(uninstallChoice === 1 ? palette.danger : palette.muted)}
                    >
                      {uninstallChoice === 1 ? "> " : "  "}[{strings.uninstall.confirmButton}]
                    </Text>
                  </Box>
                </Box>
              </>
            )}
          </Box>
        )}

        {/* Inline status notice */}
        {statusNotice && (
          <Box borderStyle="single" {...bc(palette.border)} paddingX={1}>
            <Text>{statusNotice}</Text>
          </Box>
        )}
      </Box>

      {/* Pinned Footer */}
      <Box
        borderStyle="single"
        borderTop
        borderBottom={false}
        borderLeft={false}
        borderRight={false}
        {...bc(palette.border)}
        justifyContent="space-between"
        paddingTop={0}
      >
        <Text dimColor>{strings.footerShortcuts}</Text>
        {isWide && <Text dimColor>{strings.footerAiHint}</Text>}
      </Box>
    </Box>
  );
}
