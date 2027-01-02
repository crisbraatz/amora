---
title: Referencia de Comandos, TUI, CLI y Configuración
description: Especificación completa de los 8 comandos /amora*, pestañas de la TUI amora, grupos JSON de amora-core y esquema settings.json.
version: v1.0
locale: es
docSlug: commands-reference
chapter: 6
order: 6
---

> **Dónde estamos en la historia**: Referencia exacta de cada superficie expuesta por Amora — los 8 comandos `/amora*`, la TUI `amora`, la CLI interna `amora-core` y `~/.amora/settings.json`.

## 1. Los 8 Comandos Canónicos `/amora*`

| Comando | Responsabilidad Única |
| :--- | :--- |
| **`/amora`** | Panel de solo lectura: resumen del proyecto, conteos del backlog (resaltando fixes `high`), sesiones activas, stack o 5 proyectos recientes. |
| **`/amora-config`** | Editor global de preferencias para todos los proyectos y asistentes: perfil, idioma, estilo de explicación, ritmo de preguntas, autonomía y política de Git. |
| **`/amora-project`** | Inicializa un proyecto nuevo (`new`) con stack LTS/STS e identidad visual opcional o adopta un repositorio existente (`onboard`) en solo lectura. |
| **`/amora-backlog`** | Lista, agrega, edita, elimina o lanza la ejecución (**Ejecutar**) de ítems planificados de `feature`, `task` y `fix` (`high`/`medium`/`low`). |
| **`/amora-work`** | Entrega directa en Tres Actos para crear, cambiar o eliminar `feature`, ejecutar `task` o corregir `fix`, limpiando ítems completados del backlog. |
| **`/amora-session`** | Continuidad entre asistentes de IA con dos acciones: **Retomar** (`claim-once`) o **Eliminar** (destruye sesión y worktree). |
| **`/amora-update`** | Revisa versiones de la stack, aplica actualizaciones estables LTS/STS con OSV-Scanner y refresca guías oficiales. |
| **`/amora-audit`** | Auditoría de solo lectura de seguridad, arquitectura y calidad devolviendo hallazgos priorizados de `fix` y `task` para aprobar en el backlog. |

## 2. Aplicación Interactiva de Terminal (`amora`)

Ejecuta **`amora`** sin argumentos: **`1 Resumen`** · **`2 Diagnóstico`** · **`3 Actualizar`** · **`4 Desinstalar`**. Atajos: `Tab` / `←` `→` / `1`–`4` cambian pestañas, `Enter` confirma, `Esc` regresa/sale, `q` / `Ctrl+C` cierra.

## 3. CLI Determinista Interna (`amora-core`)

Devuelve siempre JSON determinista (`preflight`, `env-check`, `adapters`, `settings`, `project`, `context`, `l3-index`, `backlog`, `session`, `worktree`, `catalog`, `skill-architect`, `security`, `test-tiers`).

## 4. Esquema Global (`~/.amora/settings.json`)

```json
{
  "schema_version": "1.0",
  "onboarding_completed": true,
  "profile": {
    "persona": "developer",
    "language": "es",
    "explanation_style": "balanced",
    "question_style": "grouped"
  },
  "workflow": {
    "autonomy_level": "balanced",
    "git_finish_policy": {
      "branch_strategy": "feature_branch",
      "push_on_finish": false
    }
  }
}
```
