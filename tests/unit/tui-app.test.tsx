import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { render } from "ink-testing-library";
import type { DoctorData } from "../../src/cli/doctor.js";
import { AmoraTuiApp, type TuiServices } from "../../src/cli/tui/App.js";
import { getTuiStrings, resolveTuiLocale } from "../../src/cli/tui/i18n.js";
import { createTuiPalette, isNoColorEnabled } from "../../src/cli/tui/theme.js";

// eslint-disable-next-line no-control-regex
const ANSI_RE = /\u001B\[[0-9;?]*[A-Za-z]/g;

function stripAnsi(text: string): string {
  return text.replace(ANSI_RE, "");
}

function tick(ms = 35): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function makeSampleDoctorData(overrides: Partial<DoctorData> = {}): DoctorData {
  return {
    version: "1.0.0",
    healthy: true,
    tools: [
      { name: "git", required: true, ok: true, version: "2.98.0", command: "git", argsPrefix: [], message: "Git 2.98.0 ready." },
      { name: "node", required: true, ok: true, version: "26.15.1", command: "node", argsPrefix: [], message: "Node.js 26.15.1 ready." },
      {
        name: "python",
        required: true,
        ok: true,
        version: "3.15.3",
        command: "python3",
        argsPrefix: [],
        message: "Python 3.15.3 (sqlite3 3.51.2 FTS5) ready.",
        details: { sqlite_version: "3.51.2", fts5: true },
      },
      { name: "uv", required: true, ok: true, version: "0.14.0", command: "uv", argsPrefix: [], message: "uv 0.14.0 ready." },
      { name: "skillspector", required: true, ok: true, version: "2.14.0", command: "skillspector", argsPrefix: [], message: "NVIDIA SkillSpector 2.14.0 (pinned) ready." },
    ],
    connectedAdapters: [
      { id: "claude", displayName: "Claude Code" },
      { id: "codex", displayName: "OpenAI Codex" },
    ],
    adaptersDiff: {
      added: [],
      repaired: [],
      removed: [],
      healthy: ["claude", "codex"],
    },
    launcher: {
      status: "ok",
      path: "/home/dev/.amora/bin/amora",
    },
    repos: { active: 2, missing: 0 },
    sessions: {
      open: 0,
      broken: 0,
      stale: 0,
      brokenDetails: [],
      staleDetails: [],
    },
    orphanWorktreesPruned: 0,
    update: {
      status: "up_to_date",
      available: false,
      latestVersion: "1.0.0",
      blockedBySessions: false,
      message: "Amora 1.0.0 is up to date.",
    },
    ...overrides,
  };
}

await describe("Amora interactive TUI (Ink 8 + React 19)", async () => {
  await it("resolves locale from user preference -> OS locale -> en-US fallback, uses feminine pt-BR/es taglines, and honors NO_COLOR", () => {
    assert.equal(resolveTuiLocale("pt-BR", "en-US"), "pt-BR");
    assert.equal(resolveTuiLocale("es-MX", "en-US"), "es");
    assert.equal(resolveTuiLocale("auto", "pt_BR"), "pt-BR");
    assert.equal(resolveTuiLocale("auto", "es-ES"), "es");
    assert.equal(resolveTuiLocale("auto", "fr-FR"), "en-US");
    assert.equal(resolveTuiLocale(undefined, undefined), "en-US");

    assert.equal(getTuiStrings("en-US").tagline, "A developer's best friend.");
    assert.equal(getTuiStrings("pt-BR").tagline, "A melhor amiga de quem desenvolve.");
    assert.equal(getTuiStrings("es").tagline, "La mejor amiga de quien desarrolla.");

    assert.equal(isNoColorEnabled({ NO_COLOR: "1" }), true);
    assert.equal(isNoColorEnabled({ NO_COLOR: "" }), false);
    assert.equal(isNoColorEnabled({}), false);

    const noColorPalette = createTuiPalette({ NO_COLOR: "1" });
    assert.equal(noColorPalette.noColor, true);
    assert.equal(noColorPalette.brand, undefined);
    const richPalette = createTuiPalette({});
    assert.equal(richPalette.noColor, false);
    assert.ok(richPalette.brand !== undefined);

    for (const loc of ["en-US", "pt-BR", "es"] as const) {
      const s = getTuiStrings(loc);
      assert.equal(s.tabs.length, 4);
      assert.ok(s.noArgsNotice.length > 10);
      assert.ok(s.nonTtyNotice("1.0.0").includes("1.0.0"));
    }
  });

  await it("navigates all 4 tabs via Tab/arrows/numbers, aligns [OK] AI badges, omits header badge & Quick Actions, and enforces safe Cancel-default Uninstall", async () => {
    let doctorCalls = 0;
    let updateCalls = 0;
    let uninstallCalls = 0;

    const updateInfo: DoctorData["update"] = {
      status: "update_available",
      available: true,
      latestVersion: "1.0.1",
      blockedBySessions: false,
      message: "Update available: 1.0.1",
    };

    const services: TuiServices = {
      runDoctor: async () => {
        await Promise.resolve();
        doctorCalls += 1;
        return makeSampleDoctorData({ orphanWorktreesPruned: 1, update: updateInfo });
      },
      runUpdate: async () => {
        await Promise.resolve();
        updateCalls += 1;
        return {
          status: "updated",
          currentVersion: "1.0.0",
          targetVersion: "1.0.1",
          openSessions: [],
          sharedOutdatedTools: [],
          message: "Updated Amora from v1.0.0 to v1.0.1.",
        };
      },
      runUninstall: async () => {
        await Promise.resolve();
        uninstallCalls += 1;
        return {
          removedRoot: "/tmp/fake-amora",
          unlinkedAdapters: ["claude", "codex"],
          cleanedProfiles: ["/tmp/.zshrc"],
          cleanedWindowsPath: false,
          openSessionsRemoved: 0,
        };
      },
    };

    const instance = render(
      <AmoraTuiApp
        initialData={makeSampleDoctorData({ update: updateInfo })}
        locale="en-US"
        services={services}
        env={{ NO_COLOR: "1" }}
      />,
    );

    try {
      await tick();
      const frame0 = stripAnsi(instance.lastFrame() ?? "");
      assert.ok(frame0.includes("AMORA"));
      assert.ok(frame0.includes("A developer's best friend."));
      assert.ok(frame0.includes("v1.0.0"));
      assert.equal(frame0.includes("[HEALTHY]"), false, "Header must not show [HEALTHY] badge");
      assert.equal(frame0.includes("Quick Actions"), false, "Overview must not render Quick Actions");
      assert.ok(frame0.includes("[OK] Claude Code"), "AI assistants must use leading [OK] badge");
      assert.ok(frame0.includes("[OK] OpenAI Codex"));
      assert.ok(frame0.includes("1 Overview"));
      assert.ok(frame0.includes("v1.0.0 -> v1.0.1"));

      // Tab -> 2 Doctor -> Enter executes services.runDoctor
      instance.stdin.write("\t");
      await tick();
      const frameDoc = stripAnsi(instance.lastFrame() ?? "");
      assert.ok(frameDoc.includes("1. Runtime Dependencies & Launcher"));
      instance.stdin.write("\r");
      await tick(60);
      assert.equal(doctorCalls, 1);
      assert.ok(stripAnsi(instance.lastFrame() ?? "").includes("Diagnostics refreshed"));

      // Tab -> 3 Update -> Enter executes services.runUpdate
      instance.stdin.write("\t");
      await tick();
      assert.ok(stripAnsi(instance.lastFrame() ?? "").includes("Update to v1.0.1 now"));
      instance.stdin.write("\r");
      await tick(60);
      assert.equal(updateCalls, 1);
      assert.ok(stripAnsi(instance.lastFrame() ?? "").includes("Updated Amora from v1.0.0 to v1.0.1"));

      // Tab -> 4 Uninstall -> Enter immediately hits safe Cancel default (MUST NOT uninstall!)
      instance.stdin.write("\t");
      await tick();
      assert.ok(stripAnsi(instance.lastFrame() ?? "").includes("Will NEVER touch"));
      instance.stdin.write("\r");
      await tick();
      assert.equal(uninstallCalls, 0);
      assert.ok(stripAnsi(instance.lastFrame() ?? "").includes("Required Dependencies"));

      // Jump directly to tab 4 with key '4', move Right to Confirm, press Enter -> uninstalls cleanly
      instance.stdin.write("4");
      await tick();
      instance.stdin.write("\u001B[C");
      await tick();
      instance.stdin.write("\r");
      await tick(60);
      assert.equal(uninstallCalls, 1);
      const frameUninstalled = stripAnsi(instance.lastFrame() ?? "");
      assert.ok(frameUninstalled.includes("Amora global installation removed cleanly."));
      assert.ok(frameUninstalled.includes("All project repositories were left untouched."));
    } finally {
      instance.unmount();
    }
  });

  await it("renders fully translated pt-BR and es interfaces with zero leaked English status labels and blocks updates when sessions are open", async () => {
    let updateCalls = 0;
    const services: TuiServices = {
      runDoctor: async () => Promise.resolve(makeSampleDoctorData()),
      runUpdate: async () => {
        await Promise.resolve();
        updateCalls += 1;
        return {
          status: "up_to_date",
          currentVersion: "1.0.0",
          targetVersion: "1.0.0",
          openSessions: [],
          sharedOutdatedTools: [],
          message: "Amora v1.0.0 is already up to date. AI adapters reconciled.",
        };
      },
      runUninstall: async () =>
        Promise.resolve({
          removedRoot: "",
          unlinkedAdapters: [],
          cleanedProfiles: [],
          cleanedWindowsPath: false,
          openSessionsRemoved: 0,
        }),
    };

    // pt-BR Doctor & Overview checks (zero English leaks!)
    const ptInst = render(
      <AmoraTuiApp
        initialData={makeSampleDoctorData()}
        locale="pt-BR"
        services={services}
        env={{ NO_COLOR: "1" }}
      />,
    );
    try {
      await tick();
      const ptOverview = stripAnsi(ptInst.lastFrame() ?? "");
      assert.ok(ptOverview.includes("A melhor amiga de quem desenvolve."));
      assert.ok(ptOverview.includes("1 Visão Geral"));
      assert.ok(ptOverview.includes("[OK] Claude Code"));
      assert.equal(ptOverview.includes("Ações Rápidas"), false);
      assert.equal(ptOverview.includes("[SAUDÁVEL]"), false);

      // Tab 2: Doctor in pt-BR must translate ready, up to date, active, missing, open, broken, stale
      ptInst.stdin.write("2");
      await tick();
      const ptDoctor = stripAnsi(ptInst.lastFrame() ?? "");
      assert.ok(ptDoctor.includes("v2.98.0 pronto"));
      assert.ok(ptDoctor.includes("v3.15.3 (FTS5) pronto"));
      assert.ok(ptDoctor.includes("v2.14.0 (fixada) pronta"));
      assert.ok(ptDoctor.includes("2 ativos, 0 ausentes"));
      assert.ok(ptDoctor.includes("0 abertas, 0 corrompidas, 0 inativas"));
      assert.ok(ptDoctor.includes("Versão: v1.0.0 (atualizada)"));
      assert.equal(/\bready\b/i.test(ptDoctor), false, `Untranslated 'ready' leaked: ${ptDoctor}`);
      assert.equal(/up to date/i.test(ptDoctor), false, `Untranslated 'up to date' leaked: ${ptDoctor}`);
      assert.equal(/\bactive\b/i.test(ptDoctor), false, `Untranslated 'active' leaked: ${ptDoctor}`);
      assert.equal(/\bbroken\b/i.test(ptDoctor), false, `Untranslated 'broken' leaked: ${ptDoctor}`);

      // Tab 3: Update in pt-BR shows '(atualizada)' and localized result message
      ptInst.stdin.write("3");
      await tick();
      const ptUpdate = stripAnsi(ptInst.lastFrame() ?? "");
      assert.ok(ptUpdate.includes("v1.0.0 (atualizada)"));
      ptInst.stdin.write("\r");
      await tick(60);
      const ptUpdateDone = stripAnsi(ptInst.lastFrame() ?? "");
      assert.ok(ptUpdateDone.includes("Amora v1.0.0 já está atualizada."));
      assert.equal(/up to date/i.test(ptUpdateDone), false);
    } finally {
      ptInst.unmount();
    }

    // Blocked update in pt-BR
    updateCalls = 0;
    const blocked = render(
      <AmoraTuiApp
        initialData={makeSampleDoctorData({
          sessions: { open: 1, broken: 0, stale: 0, brokenDetails: [], staleDetails: [] },
          update: {
            status: "update_available",
            available: true,
            latestVersion: "1.0.1",
            blockedBySessions: true,
            message: "Blocked by open session",
          },
        })}
        locale="pt-BR"
        services={services}
        initialTab={2}
      />,
    );
    try {
      await tick();
      const ptBlocked = stripAnsi(blocked.lastFrame() ?? "");
      assert.ok(ptBlocked.includes("Atualização Bloqueada"));
      blocked.stdin.write("\r");
      await tick();
      assert.equal(updateCalls, 0);
    } finally {
      blocked.unmount();
    }

    // Spanish check
    const esInst = render(
      <AmoraTuiApp
        initialData={makeSampleDoctorData()}
        locale="es"
        services={services}
      />,
    );
    try {
      await tick();
      const esFrame = stripAnsi(esInst.lastFrame() ?? "");
      assert.ok(esFrame.includes("La mejor amiga de quien desarrolla."));
      assert.ok(esFrame.includes("1 Resumen"));
      assert.ok(esFrame.includes("[OK] Claude Code"));
    } finally {
      esInst.unmount();
    }
  });
});
