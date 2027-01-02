---
title: Adaptadores de IA y Libertad de Modelo
description: Los 9 asistentes de IA Tier-1 soportados, rutas globales, detección por doble señal, reconciliación SHA-256 y libertad total para elegir modelos.
version: v1.0
locale: es
docSlug: adapters-and-models
chapter: 7
order: 7
---

> **Dónde estamos en la historia**: Amora funciona en los principales asistentes de código con IA sin atarte a un solo proveedor, editor o modelo.

## 1. Asistentes de IA Soportados (9 Proveedores Tier-1)

Amora registra **exclusivamente los 8 comandos canónicos `/amora*`** en cada asistente detectado y rastrea su digest SHA-256 en `~/.amora/adapters.json`:

| ID | Asistente de IA | Formato | Ruta Global |
| :--- | :--- | :--- | :--- |
| `claude` | **Claude Code** | `command_md` | `~/.claude/commands/<cmd>.md` |
| `codex` | **OpenAI Codex** | `command_md` | `~/.codex/prompts/<cmd>.md` |
| `antigravity` | **Google Antigravity** | `skill_entrypoint_md` | `~/.gemini/config/skills/<cmd>/SKILL.md` |
| `cursor` | **Cursor** | `command_md` | `~/.cursor/commands/<cmd>.md` |
| `windsurf` | **Windsurf** | `command_md` | `~/.codeium/windsurf/global_workflows/<cmd>.md` |
| `opencode` | **OpenCode** | `command_md` | `$XDG_CONFIG_HOME/opencode/commands/<cmd>.md` |
| `copilot` | **GitHub Copilot** | `skill_entrypoint_md` | `~/.copilot/skills/<cmd>/SKILL.md` |
| `roo` | **Roo Code** | `command_md` | `~/.roo/commands/<cmd>.md` |
| `cline` | **Cline** | `command_md` | `~/.cline/workflows/<cmd>.md` |

## 2. Detección de Doble Señal y Reconciliación SHA-256

Detecta asistentes mediante binarios, aplicaciones de escritorio, extensiones o configuraciones reales (sin falsos positivos por carpetas vacías), enlaza nuevos asistentes automáticamente, repara archivos gestionados dañados mediante SHA-256 y limpia solo sus propios archivos al desinstalar un asistente.

## 3. Libertad Total de Modelos

Amora no guarda configuración de modelos en `~/.amora/settings.json`: elige cualquier modelo dentro de tu cliente de IA. Los nuevos modelos funcionan desde el primer día sin cambiar configuración.
