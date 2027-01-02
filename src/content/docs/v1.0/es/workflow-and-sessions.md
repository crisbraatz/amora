---
title: Flujo, Worktrees, Test Tiers Selectivos y Sesiones entre IAs
description: Ciclo de entrega en Tres Actos, worktrees Git aislados, ejecución por oleadas, niveles selectivos fast/affected/full, máquina de estados y retomada claim-once.
version: v1.0
locale: es
docSlug: workflow-and-sessions
chapter: 3
order: 3
---

> **Dónde estamos en la historia**: Cada funcionalidad, tarea técnica, corrección o actualización avanza por el motor de entrega en Tres Actos — trabajando en aislamiento y permitiendo cambiar de asistente de IA en cualquier momento sin perder contexto.

## 1. Ciclo de Entrega en Tres Actos (Planifica en Grande, Ejecuta en Pequeño)

```text
Acto 1 (Planificar)            Ejecución + Verificación         Acto 2 (Opcional)   Acto 3 (Entregar)
───────────────────            ────────────────────────         ─────────────────   ─────────────────
Preflight y Contexto    ──▶    Worktree Git Aislado      ──▶    [UI_REVIEW]   ──▶   Sync Dominio L3
Plan por Oleadas (DAG)         Control `fast` por Oleada        (capturas o         Rebase Seguro
Aprobación Única               Verificador Independiente        preview local)      Política de Git
+ Revisión Visual UI           (`affected` + Seguridad)                             Limpieza Inmediata
```

1. **Acto 1 — Planificar en Grande**: Resuelve solo las guías relevantes, redacta un plan por oleadas con `scope_files` disjuntos y criterios `Given / When / Then`, consulta una sola vez el modo de revisión visual (`none`, `snapshots` o `live_preview`) cuando cambia la UI y espera aprobación explícita antes de editar archivos.
2. **Ejecutar en Pequeño**: Trabaja oleada por oleada en un worktree Git aislado, ejecutando verificaciones `fast` y guardando checkpoints sanitizados.
3. **Verificación Independiente (`VERIFYING`)**: Audita el diff completo, corre pruebas `affected` o `full`, escanea seguridad sobre el diff, valida pureza del repositorio y audita UI/WCAG/movimiento.
4. **Acto 2 y Acto 3**: Pausa en `UI_REVIEW` si fue solicitado, actualiza la documentación viva de dominio, elimina el ítem completado del backlog, aplica rebase seguro y tu política de Git, y elimina de inmediato la sesión y el worktree temporal.

## 2. Niveles Selectivos de Pruebas (`fast`, `affected`, `full`)

| Nivel | Cuándo corre | Qué ejecuta |
| :--- | :--- | :--- |
| **`fast`** | Después de cada oleada | Controles estáticos (`strict_zero` o `no_new_warnings`), build/typecheck y pruebas unitarias rápidas |
| **`affected`** | Verificador independiente y PRs | Áreas afectadas por `git diff` + conjunto crítico **`smoke`**; escala a `full` cuando cambian `shared_triggers` o archivos no mapeados |
| **`full`** | Releases, tags e infraestructura | 100% de todas las suites, pruebas E2E y plataformas de sistema operativo |

## 3. Continuidad entre Asistentes de IA (`claim-once`)

Las sesiones activas se guardan fuera del repositorio en `~/.amora/sessions/<project-id>/<session-id>/` con `handoff.md` sanitizado de máximo **8 KB UTF-8**. Al cambiar de asistente con `/amora-session`, una liberación limpia permite retomar al instante, mientras que un bloqueo activo exige confirmación explícita (`--force`) para evitar colisiones.
