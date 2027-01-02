---
title: Registros de Decisión de Arquitectura (ADRs)
description: Decisiones arquitectónicas inmutables sobre el núcleo determinista en TypeScript + Python 3, skills privadas en 3 capas y sesiones efímeras con worktrees aislados.
version: v1.0
locale: es
docSlug: architecture-decisions
chapter: 8
order: 8
---

> **Dónde estamos en la historia**: Estos registros documentan las decisiones fundamentales que definen el runtime, el modelo de conocimiento y el aislamiento de sesiones en Amora.

## ADR `a7k2`: Núcleo Determinista en TypeScript (Node LTS) + Herramientas Python 3

- **Estado**: Aceptada · **Fecha**: 2027-01-02

Implementa `amora` y `amora-core` en **TypeScript estricto para Node.js Active LTS (ESM nativo, cero dependencias npm en runtime)**, integrando `skill-architect` (Python 3 stdlib + NVIDIA SkillSpector `v2.14.0`) y el indexador SQLite3 FTS5 sin LLM, ejecutando todos los binarios externos con `execFile` (`shell: false`).

---

## ADR `c4m9`: Arquitectura Privada en 3 Capas con Resolución por Superficie

- **Estado**: Aceptada · **Fecha**: 2027-01-02

Mantiene **todas** las skills privadas al motor (17 dominios globales Nivel 1, guías de stack Nivel 2 con caché global de 30 días y dominio vivo Nivel 3 en Markdown con SQLite3 FTS5) y registra en los asistentes de IA **exclusivamente los 8 comandos canónicos `/amora*`**.

---

## ADR `f8p3`: Sesiones Globales Efímeras, Worktrees Aislados y Repositorios Concretos

- **Estado**: Aceptada · **Fecha**: 2027-01-02

Almacena sesiones activas, checkpoints y `handoff.md` (máximo 8 KB) exclusivamente en `~/.amora/sessions/`, aísla worktrees en `~/.amora/worktrees/`, protege la retomada entre IAs con `claim-once`, elimina el estado temporal inmediatamente al concluir y bloquea auto-actualizaciones mientras existan sesiones abiertas.
