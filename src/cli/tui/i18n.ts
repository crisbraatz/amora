import type { ToolCheckResult } from "../../core/env-check.js";
import type { DoctorData } from "../doctor.js";
import type { UpdateResult } from "../update.js";

export type SupportedTuiLocale = "en-US" | "pt-BR" | "es";

export interface TuiStrings {
  readonly tagline: string;
  readonly tabs: readonly [string, string, string, string];
  readonly footerShortcuts: string;
  readonly footerAiHint: string;
  readonly noArgsNotice: string;
  readonly nonTtyNotice: (version: string) => string;
  readonly common: {
    readonly okBadge: string;
    readonly failBadge: string;
    readonly missing: string;
    readonly none: string;
  };
  readonly overview: {
    readonly dependenciesTitle: string;
    readonly assistantsTitle: string;
    readonly noAssistants: string;
    readonly activeReposLabel: string;
    readonly openSessionsLabel: string;
    readonly updateAvailableBanner: (current: string, latest: string) => string;
    readonly updateBlockedBanner: (openCount: number) => string;
  };
  readonly doctor: {
    readonly runtimesTitle: string;
    readonly adaptersAndStateTitle: string;
    readonly launcherLabel: string;
    readonly launcherOk: string;
    readonly launcherRepaired: string;
    readonly launcherMissing: string;
    readonly launcherNotInstalled: string;
    readonly addedLabel: string;
    readonly repairedLabel: string;
    readonly removedLabel: string;
    readonly healthyLabel: string;
    readonly reposLabel: string;
    readonly reposSummary: (active: number, missing: number) => string;
    readonly sessionsLabel: string;
    readonly sessionsSummary: (open: number, broken: number, stale: number) => string;
    readonly orphanWorktreesLabel: string;
    readonly updateStatusLabel: string;
    readonly formatToolStatus: (tool: ToolCheckResult) => string;
    readonly formatUpdateStatus: (version: string, update: DoctorData["update"]) => string;
    readonly resultTitle: string;
    readonly resultHealthy: string;
    readonly resultActionRequired: string;
    readonly rerunButton: string;
    readonly runningMessage: string;
    readonly rerunDoneMessage: string;
  };
  readonly update: {
    readonly title: string;
    readonly installedLabel: string;
    readonly latestLabel: string;
    readonly upToDateBadge: string;
    readonly openSessionsLabel: string;
    readonly safeToUpdate: string;
    readonly blockedTitle: string;
    readonly blockedHint: string;
    readonly checkNowButton: string;
    readonly updateNowButton: (latest: string) => string;
    readonly workingMessage: string;
    readonly sharedOutdatedTitle: string;
    readonly formatResult: (result: UpdateResult) => string;
  };
  readonly uninstall: {
    readonly scopeTitle: string;
    readonly willRemoveLabel: string;
    readonly willRemoveValue: string;
    readonly neverTouchLabel: string;
    readonly neverTouchValue: string;
    readonly confirmTitle: string;
    readonly confirmPrompt: string;
    readonly cancelButton: string;
    readonly confirmButton: string;
    readonly workingMessage: string;
    readonly doneTitle: string;
    readonly doneRemovedDir: string;
    readonly doneUnlinked: string;
    readonly doneProjectsSafe: string;
    readonly doneExitHint: string;
  };
}

function formatToolEn(tool: ToolCheckResult): string {
  if (tool.ok) {
    const ver = tool.version ? `v${tool.version}` : "ok";
    if (tool.name === "python") {
      return `${ver} (FTS5) ready`;
    }
    if (tool.name === "skillspector") {
      return `${ver} (pinned) ready`;
    }
    return `${ver} ready`;
  }
  return tool.message;
}

function formatToolPtBr(tool: ToolCheckResult): string {
  if (tool.ok) {
    const ver = tool.version ? `v${tool.version}` : "ok";
    if (tool.name === "python") {
      return `${ver} (FTS5) pronto`;
    }
    if (tool.name === "skillspector") {
      return `${ver} (fixada) pronta`;
    }
    return `${ver} pronto`;
  }
  const msg = tool.message;
  if (/was not found/i.test(msg)) {
    return tool.name === "skillspector"
      ? "não encontrada (execute Diagnóstico para reinstalar)"
      : "não encontrado no PATH";
  }
  const belowMatch = /Version\s+([^\s]+)\s+is below the required minimum\s+([^\s.]+)/i.exec(msg);
  if (belowMatch?.[1] && belowMatch[2]) {
    return `v${belowMatch[1]} abaixo do mínimo exigido (v${belowMatch[2]})`;
  }
  if (/pre-release/i.test(msg)) {
    return `versão pré-lançamento (${tool.version ?? "?"}) bloqueada pela política LTS/STS`;
  }
  if (/lacks FTS5/i.test(msg)) {
    return `Python ${tool.version ?? ""} sem suporte a sqlite3 FTS5`;
  }
  const pinMatch = /does not match required pinned version\s+([^\s.]+)/i.exec(msg);
  if (pinMatch?.[1]) {
    return `v${tool.version ?? "?"} difere da versão fixada (v${pinMatch[1]})`;
  }
  return msg;
}

function formatToolEs(tool: ToolCheckResult): string {
  if (tool.ok) {
    const ver = tool.version ? `v${tool.version}` : "ok";
    if (tool.name === "python") {
      return `${ver} (FTS5) listo`;
    }
    if (tool.name === "skillspector") {
      return `${ver} (fijada) lista`;
    }
    return `${ver} listo`;
  }
  const msg = tool.message;
  if (/was not found/i.test(msg)) {
    return tool.name === "skillspector"
      ? "no encontrada (ejecuta Diagnóstico para reinstalar)"
      : "no encontrado en PATH";
  }
  const belowMatch = /Version\s+([^\s]+)\s+is below the required minimum\s+([^\s.]+)/i.exec(msg);
  if (belowMatch?.[1] && belowMatch[2]) {
    return `v${belowMatch[1]} por debajo del mínimo requerido (v${belowMatch[2]})`;
  }
  if (/pre-release/i.test(msg)) {
    return `versión preliminar (${tool.version ?? "?"}) bloqueada por la política LTS/STS`;
  }
  if (/lacks FTS5/i.test(msg)) {
    return `Python ${tool.version ?? ""} sin soporte para sqlite3 FTS5`;
  }
  const pinMatch = /does not match required pinned version\s+([^\s.]+)/i.exec(msg);
  if (pinMatch?.[1]) {
    return `v${tool.version ?? "?"} no coincide con la versión fijada (v${pinMatch[1]})`;
  }
  return msg;
}

const EN_US: TuiStrings = {
  tagline: "A developer's best friend.",
  tabs: ["1 Overview", "2 Doctor", "3 Update", "4 Uninstall"],
  footerShortcuts: "Tab / Left-Right: tabs  |  Enter: confirm  |  q: quit",
  footerAiHint: "Run /amora* inside your AI assistant",
  noArgsNotice: "Amora is an interactive terminal app. Simply run 'amora' with no arguments.",
  nonTtyNotice: (version) =>
    `Amora v${version} — open an interactive terminal and run 'amora' to launch the interface.`,
  common: {
    okBadge: "[OK]",
    failBadge: "[FAIL]",
    missing: "missing",
    none: "none",
  },
  overview: {
    dependenciesTitle: "Required Dependencies",
    assistantsTitle: "Connected AI Assistants (8 /amora* commands)",
    noAssistants: "None detected yet (run Doctor after installing an AI assistant).",
    activeReposLabel: "Active projects",
    openSessionsLabel: "Open sessions",
    updateAvailableBanner: (current, latest) =>
      `Update available: v${current} -> v${latest}. Open tab 3 Update to apply safely.`,
    updateBlockedBanner: (openCount) =>
      `Update paused: ${String(openCount)} open session(s). Finish or discard via /amora-session first.`,
  },
  doctor: {
    runtimesTitle: "1. Runtime Dependencies & Launcher",
    adaptersAndStateTitle: "2. AI Assistants & Global State",
    launcherLabel: "CLI launcher",
    launcherOk: "OK",
    launcherRepaired: "REPAIRED",
    launcherMissing: "MISSING (re-run installer)",
    launcherNotInstalled: "not installed globally",
    addedLabel: "Added",
    repairedLabel: "Repaired",
    removedLabel: "Removed",
    healthyLabel: "Healthy",
    reposLabel: "Registered repos",
    reposSummary: (active, missing) => `${String(active)} active, ${String(missing)} missing`,
    sessionsLabel: "Sessions",
    sessionsSummary: (open, broken, stale) =>
      `${String(open)} open, ${String(broken)} broken, ${String(stale)} stale`,
    orphanWorktreesLabel: "Orphan worktrees pruned",
    updateStatusLabel: "Version",
    formatToolStatus: formatToolEn,
    formatUpdateStatus: (version, update) => {
      if (update.status === "update_available" && update.latestVersion) {
        return `v${version} -> v${update.latestVersion}`;
      }
      if (update.status === "skipped_disabled") {
        return "disabled";
      }
      if (update.status === "offline_or_failed") {
        return "offline";
      }
      return `v${version} (up to date)`;
    },
    resultTitle: "Diagnostics Result",
    resultHealthy: "Environment is healthy.",
    resultActionRequired: "Action required (see [FAIL] items above).",
    rerunButton: "Re-run Doctor & Repair (Enter)",
    runningMessage: "Running environment diagnostics and repairs...",
    rerunDoneMessage: "Diagnostics refreshed and verified.",
  },
  update: {
    title: "Amora Self-Update",
    installedLabel: "Installed version",
    latestLabel: "Latest stable release",
    upToDateBadge: "up to date",
    openSessionsLabel: "Open sessions",
    safeToUpdate: "0 (safe to update)",
    blockedTitle: "Update Blocked (Safety Guard)",
    blockedHint:
      "Finish or discard active sessions in your AI assistant using /amora-session before updating.",
    checkNowButton: "Check again now (Enter)",
    updateNowButton: (latest) => `Update to v${latest} now (Enter)`,
    workingMessage: "Checking release manifest and verifying SHA-256...",
    sharedOutdatedTitle: "Shared OS runtimes needing manual upgrade:",
    formatResult: (res) => {
      if (res.status === "up_to_date") {
        return `Amora v${res.currentVersion} is already up to date. AI adapters reconciled.`;
      }
      if (res.status === "updated" && res.targetVersion) {
        return `Updated Amora from v${res.currentVersion} to v${res.targetVersion}. Open a new terminal to use the updated version.`;
      }
      if (res.status === "blocked_by_sessions") {
        return `Update blocked: ${String(res.openSessions.length)} open session(s). Finish or discard via /amora-session first.`;
      }
      return res.message;
    },
  },
  uninstall: {
    scopeTitle: "Global Uninstall Scope (Safe by Design)",
    willRemoveLabel: "Will remove",
    willRemoveValue: "~/.amora/, AI /amora* links, and shell PATH entry",
    neverTouchLabel: "Will NEVER touch",
    neverTouchValue: "Your projects and any <repo>/.amora/ directories",
    confirmTitle: "Confirmation Required (Left / Right + Enter)",
    confirmPrompt: "Remove global Amora installation from this machine?",
    cancelButton: "Cancel (Safe Default)",
    confirmButton: "Confirm Global Uninstall",
    workingMessage: "Removing global Amora files and unlinking AI adapters...",
    doneTitle: "Amora global installation removed cleanly.",
    doneRemovedDir: "Removed directory",
    doneUnlinked: "Unlinked AI assistants",
    doneProjectsSafe: "All project repositories were left untouched.",
    doneExitHint: "Press Enter or q to exit.",
  },
};

const PT_BR: TuiStrings = {
  tagline: "A melhor amiga de quem desenvolve.",
  tabs: ["1 Visão Geral", "2 Diagnóstico", "3 Atualizar", "4 Desinstalar"],
  footerShortcuts: "Tab / Setas: abas  |  Enter: confirmar  |  q: sair",
  footerAiHint: "Use /amora* dentro da sua IA",
  noArgsNotice:
    "Amora é um aplicativo interativo de terminal. Digite apenas 'amora' sem argumentos.",
  nonTtyNotice: (version) =>
    `Amora v${version} — abra um terminal interativo e execute 'amora' para abrir a interface.`,
  common: {
    okBadge: "[OK]",
    failBadge: "[FALHA]",
    missing: "ausente",
    none: "nenhuma",
  },
  overview: {
    dependenciesTitle: "Dependências Obrigatórias",
    assistantsTitle: "IAs Conectadas (8 comandos /amora*)",
    noAssistants: "Nenhuma detectada ainda (execute Diagnóstico após instalar uma IA).",
    activeReposLabel: "Projetos ativos",
    openSessionsLabel: "Sessões abertas",
    updateAvailableBanner: (current, latest) =>
      `Atualização disponível: v${current} -> v${latest}. Abra a aba 3 Atualizar para aplicar.`,
    updateBlockedBanner: (openCount) =>
      `Atualização pausada: ${String(openCount)} sessão(ões) aberta(s). Encerre via /amora-session antes.`,
  },
  doctor: {
    runtimesTitle: "1. Dependências e Launcher",
    adaptersAndStateTitle: "2. IAs Conectadas e Estado Global",
    launcherLabel: "Launcher CLI",
    launcherOk: "OK",
    launcherRepaired: "REPARADO",
    launcherMissing: "AUSENTE (execute o instalador novamente)",
    launcherNotInstalled: "não instalado globalmente",
    addedLabel: "Adicionadas",
    repairedLabel: "Reparadas",
    removedLabel: "Removidas",
    healthyLabel: "Saudáveis",
    reposLabel: "Projetos registrados",
    reposSummary: (active, missing) => `${String(active)} ativos, ${String(missing)} ausentes`,
    sessionsLabel: "Sessões",
    sessionsSummary: (open, broken, stale) =>
      `${String(open)} abertas, ${String(broken)} corrompidas, ${String(stale)} inativas`,
    orphanWorktreesLabel: "Worktrees órfãos limpos",
    updateStatusLabel: "Versão",
    formatToolStatus: formatToolPtBr,
    formatUpdateStatus: (version, update) => {
      if (update.status === "update_available" && update.latestVersion) {
        return `v${version} -> v${update.latestVersion}`;
      }
      if (update.status === "skipped_disabled") {
        return "desativada";
      }
      if (update.status === "offline_or_failed") {
        return "sem conexão";
      }
      return `v${version} (atualizada)`;
    },
    resultTitle: "Resultado do Diagnóstico",
    resultHealthy: "Ambiente saudável.",
    resultActionRequired: "Ação necessária (veja os itens [FALHA] acima).",
    rerunButton: "Reexecutar Diagnóstico e Reparo (Enter)",
    runningMessage: "Verificando ambiente e reparando adaptadores...",
    rerunDoneMessage: "Diagnóstico atualizado e verificado.",
  },
  update: {
    title: "Atualização da Amora",
    installedLabel: "Versão instalada",
    latestLabel: "Última versão estável",
    upToDateBadge: "atualizada",
    openSessionsLabel: "Sessões abertas",
    safeToUpdate: "0 (seguro para atualizar)",
    blockedTitle: "Atualização Bloqueada (Proteção de Sessão)",
    blockedHint:
      "Finalize ou descarte sessões abertas na sua IA usando /amora-session antes de atualizar.",
    checkNowButton: "Verificar novamente agora (Enter)",
    updateNowButton: (latest) => `Atualizar para v${latest} agora (Enter)`,
    workingMessage: "Verificando manifesto da release e SHA-256...",
    sharedOutdatedTitle: "Runtimes do sistema que precisam de atualização manual:",
    formatResult: (res) => {
      if (res.status === "up_to_date") {
        return `Amora v${res.currentVersion} já está atualizada. Adaptadores de IA sincronizados.`;
      }
      if (res.status === "updated" && res.targetVersion) {
        return `Amora atualizada de v${res.currentVersion} para v${res.targetVersion}. Abra um novo terminal para usar a nova versão.`;
      }
      if (res.status === "blocked_by_sessions") {
        return `Atualização bloqueada: ${String(res.openSessions.length)} sessão(ões) aberta(s). Encerre via /amora-session antes.`;
      }
      return `Falha na atualização: ${res.message}`;
    },
  },
  uninstall: {
    scopeTitle: "Escopo da Desinstalação Global (Seguro)",
    willRemoveLabel: "Será removido",
    willRemoveValue: "~/.amora/, atalhos /amora* nas IAs e bloco no PATH",
    neverTouchLabel: "NUNCA será tocado",
    neverTouchValue: "Seus projetos e qualquer pasta <repo>/.amora/",
    confirmTitle: "Confirmação Obrigatória (Esquerda / Direita + Enter)",
    confirmPrompt: "Remover a instalação global da Amora desta máquina?",
    cancelButton: "Cancelar (Padrão Seguro)",
    confirmButton: "Confirmar Desinstalação Global",
    workingMessage: "Removendo instalação global da Amora e desvinculando IAs...",
    doneTitle: "Instalação global da Amora removida com sucesso.",
    doneRemovedDir: "Pasta removida",
    doneUnlinked: "IAs desvinculadas",
    doneProjectsSafe: "Nenhum repositório de projeto foi modificado.",
    doneExitHint: "Pressione Enter ou q para sair.",
  },
};

const ES: TuiStrings = {
  tagline: "La mejor amiga de quien desarrolla.",
  tabs: ["1 Resumen", "2 Diagnóstico", "3 Actualizar", "4 Desinstalar"],
  footerShortcuts: "Tab / Flechas: pestañas  |  Enter: confirmar  |  q: salir",
  footerAiHint: "Usa /amora* dentro de tu IA",
  noArgsNotice:
    "Amora es una aplicación interactiva de terminal. Ejecuta solo 'amora' sin argumentos.",
  nonTtyNotice: (version) =>
    `Amora v${version} — abre una terminal interactiva y ejecuta 'amora' para abrir la interfaz.`,
  common: {
    okBadge: "[OK]",
    failBadge: "[FALLO]",
    missing: "ausente",
    none: "ninguno",
  },
  overview: {
    dependenciesTitle: "Dependencias Requeridas",
    assistantsTitle: "Asistentes de IA Conectados (8 comandos /amora*)",
    noAssistants: "Ninguno detectado aún (ejecuta Diagnóstico tras instalar una IA).",
    activeReposLabel: "Proyectos activos",
    openSessionsLabel: "Sesiones abiertas",
    updateAvailableBanner: (current, latest) =>
      `Actualización disponible: v${current} -> v${latest}. Abre la pestaña 3 Actualizar.`,
    updateBlockedBanner: (openCount) =>
      `Actualización pausada: ${String(openCount)} sesión(es) abierta(s). Ciérralas con /amora-session.`,
  },
  doctor: {
    runtimesTitle: "1. Dependencias y Lanzador",
    adaptersAndStateTitle: "2. Asistentes de IA y Estado Global",
    launcherLabel: "Lanzador CLI",
    launcherOk: "OK",
    launcherRepaired: "REPARADO",
    launcherMissing: "AUSENTE (vuelve a ejecutar el instalador)",
    launcherNotInstalled: "no instalado globalmente",
    addedLabel: "Agregados",
    repairedLabel: "Reparados",
    removedLabel: "Eliminados",
    healthyLabel: "Saludables",
    reposLabel: "Proyectos registrados",
    reposSummary: (active, missing) => `${String(active)} activos, ${String(missing)} ausentes`,
    sessionsLabel: "Sesiones",
    sessionsSummary: (open, broken, stale) =>
      `${String(open)} abiertas, ${String(broken)} dañadas, ${String(stale)} inactivas`,
    orphanWorktreesLabel: "Worktrees huérfanos limpiados",
    updateStatusLabel: "Versión",
    formatToolStatus: formatToolEs,
    formatUpdateStatus: (version, update) => {
      if (update.status === "update_available" && update.latestVersion) {
        return `v${version} -> v${update.latestVersion}`;
      }
      if (update.status === "skipped_disabled") {
        return "desactivada";
      }
      if (update.status === "offline_or_failed") {
        return "sin conexión";
      }
      return `v${version} (actualizada)`;
    },
    resultTitle: "Resultado del Diagnóstico",
    resultHealthy: "El entorno está saludable.",
    resultActionRequired: "Acción requerida (revisa los elementos [FALLO] arriba).",
    rerunButton: "Reejecutar Diagnóstico y Reparación (Enter)",
    runningMessage: "Verificando entorno y reparando adaptadores...",
    rerunDoneMessage: "Diagnóstico actualizado y verificado.",
  },
  update: {
    title: "Actualización de Amora",
    installedLabel: "Versión instalada",
    latestLabel: "Última versión estable",
    upToDateBadge: "actualizada",
    openSessionsLabel: "Sesiones abiertas",
    safeToUpdate: "0 (seguro para actualizar)",
    blockedTitle: "Actualización Bloqueada (Protección)",
    blockedHint:
      "Finaliza o descarta las sesiones activas en tu IA usando /amora-session antes de actualizar.",
    checkNowButton: "Comprobar de nuevo ahora (Enter)",
    updateNowButton: (latest) => `Actualizar a v${latest} ahora (Enter)`,
    workingMessage: "Verificando manifiesto de release y SHA-256...",
    sharedOutdatedTitle: "Runtimes del sistema que requieren actualización manual:",
    formatResult: (res) => {
      if (res.status === "up_to_date") {
        return `Amora v${res.currentVersion} ya está actualizada. Adaptadores de IA sincronizados.`;
      }
      if (res.status === "updated" && res.targetVersion) {
        return `Amora actualizada de v${res.currentVersion} a v${res.targetVersion}. Abre una nueva terminal para usar la versión actualizada.`;
      }
      if (res.status === "blocked_by_sessions") {
        return `Actualización bloqueada: ${String(res.openSessions.length)} sesión(es) abierta(s). Ciérralas con /amora-session antes.`;
      }
      return `Error al actualizar: ${res.message}`;
    },
  },
  uninstall: {
    scopeTitle: "Alcance de Desinstalación Global (Seguro)",
    willRemoveLabel: "Se eliminará",
    willRemoveValue: "~/.amora/, enlaces /amora* en IAs y entrada en PATH",
    neverTouchLabel: "NUNCA se tocará",
    neverTouchValue: "Tus proyectos ni ninguna carpeta <repo>/.amora/",
    confirmTitle: "Confirmación Requerida (Izquierda / Derecha + Enter)",
    confirmPrompt: "¿Eliminar la instalación global de Amora de esta máquina?",
    cancelButton: "Cancelar (Por Defecto)",
    confirmButton: "Confirmar Desinstalación Global",
    workingMessage: "Eliminando instalación global de Amora y desvinculando IAs...",
    doneTitle: "Instalación global de Amora eliminada correctamente.",
    doneRemovedDir: "Directorio eliminado",
    doneUnlinked: "IAs desvinculadas",
    doneProjectsSafe: "Todos los repositorios de proyectos quedaron intactos.",
    doneExitHint: "Pulsa Enter o q para salir.",
  },
};

const DICTIONARIES: Readonly<Record<SupportedTuiLocale, TuiStrings>> = {
  "en-US": EN_US,
  "pt-BR": PT_BR,
  es: ES,
};

function mapTagToSupportedLocale(tag: string | undefined): SupportedTuiLocale | null {
  if (!tag) {
    return null;
  }
  const lower = tag.trim().toLowerCase();
  if (!lower || lower === "auto") {
    return null;
  }
  if (lower.startsWith("pt")) {
    return "pt-BR";
  }
  if (lower.startsWith("es")) {
    return "es";
  }
  if (lower.startsWith("en")) {
    return "en-US";
  }
  return "en-US";
}

export function resolveTuiLocale(
  configuredLanguage: string | undefined,
  detectedOsLocale: string | undefined,
): SupportedTuiLocale {
  return (
    mapTagToSupportedLocale(configuredLanguage) ??
    mapTagToSupportedLocale(detectedOsLocale) ??
    "en-US"
  );
}

export function getTuiStrings(locale: SupportedTuiLocale): TuiStrings {
  return DICTIONARIES[locale];
}
