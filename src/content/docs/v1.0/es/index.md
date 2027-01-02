---
title: Resumen de la Documentación
description: Filosofía del sistema, núcleo determinista frente al razonamiento de IA y topología global versus repositorio en Amora.
version: v1.0
locale: es
docSlug: index
order: 0
---

Te damos la bienvenida a la documentación técnica oficial de **Amora** (*La mejor amiga de quien desarrolla.*).

Esta guía recorre de principio a fin toda la arquitectura de Amora, desde la primera instalación hasta la verificación de la cadena de suministro.

## El Problema de Ingeniería que Resuelve Amora

Los asistentes modernos de código con IA son rápidos generando fragmentos cortos, pero frágiles en entregas reales de varias horas o días:

1. **Dependencia de un Solo Asistente y Pérdida de Contexto**: Llegar al límite de cuota o cambiar de editor a mitad de una funcionalidad obliga a repetir decisiones y volver a explicar cambios incompletos.
2. **Calidad Inconsistente y Prompts No Auditados**: Usar paquetes informales o rankings de popularidad introduce riesgos de prompt injection, APIs obsoletas, versiones inestables e interfaces genéricas.
3. **Contaminación del Repositorio**: Dejar planes temporales, borradores o ramas rotas dentro del proyecto degrada el historial de Git y complica el trabajo en equipo.
4. **Desajuste con el Público**: Las personas no desarrolladoras sufren con jerga de terminal y Git, mientras que la ingeniería sénior necesita planes concisos, análisis de impacto, niveles selectivos de pruebas y controles deterministas de seguridad.

Amora resuelve estos cuatro problemas con una separación clara: **un motor local determinista controla el estado, el aislamiento y la seguridad**, mientras que **tu asistente de IA elegido se enfoca en el razonamiento y la implementación**.

## Filosofía Arquitectónica: Núcleo Determinista vs. Razonamiento de IA

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                    Capa de Razonamiento de IA (Cualquier IA)               │
│   Claude Code · Codex · Antigravity · Cursor · Windsurf · OpenCode         │
│   GitHub Copilot · Roo Code · Cline                                        │
│                                                                            │
│   • 8 comandos /amora* de alcance único (cero skills internas expuestas)   │
│   • 3 protocolos internos concisos de orquestación                         │
│   • Carga selectiva de guías Nivel 1 / Nivel 2 / Nivel 3                   │
└──────────────────────────────────┬─────────────────────────────────────────┘
                                   │ CLI JSON estricto (shell: false)
┌──────────────────────────────────▼─────────────────────────────────────────┐
│                    Núcleo Determinista (`amora-core`)                      │
│   TypeScript (Node.js Active LTS >= 26, cero dependencias npm en runtime)  │
│   + Python 3 stdlib (`sqlite3` FTS5 + motor integrado `skill-architect`)   │
│                                                                            │
│   • Escrituras atómicas y locks multiplataforma • Worktrees Git aislados   │
│   • Máquina de estados y retomada claim-once    • Planificador test tiers  │
│   • Sanitización previa de secretos             • Escáneres bajo demanda   │
│   • Reconciliación SHA-256 de 9 adaptadores     • Validación de pureza     │
└────────────────────────────────────────────────────────────────────────────┘
```

## Topología Global vs. Repositorio

Cada archivo creado por Amora pertenece estrictamente a una de dos fronteras:

- **`~/.amora/` (Global — nunca versionado)**: `manifest.json`, `settings.json`, `projects.json`, `adapters.json`, binarios (`amora`, `amora-core`), escáneres en `tools/`, 17 dominios globales Nivel 1, catálogo espejo de 30 días, índices SQLite3 FTS5 descartables, sesiones efímeras y worktrees aislados.
- **`<repo>/.amora/` (Versionado — solo artefactos finales)**: `project.json`, `test-tiers.json`, `backlog/{features,tasks,fixes}/`, guías oficiales Nivel 2 de la stack y dominio de negocio vivo Nivel 3 en Markdown.

## Secuencia de Lectura (Capítulos 1–8)

| Capítulo | Guía | Contenido |
| :--- | :--- | :--- |
| **Capítulo 1** | Instalación y Primeros Pasos | Prerrequisitos, instaladores macOS/Linux y Windows, onboarding en 3 pasos y la TUI `amora` |
| **Capítulo 2** | Experiencia Adaptativa y Ciclo de Vida | Perfiles `non_developer` y `developer`, `new` vs. `onboard`, marca/craft visual y backlog de 3 tipos |
| **Capítulo 3** | Flujo, Worktrees y Sesiones entre IAs | Entrega en Tres Actos, worktrees aislados, niveles selectivos de pruebas y `claim-once` |
| **Capítulo 4** | Arquitectura Privada en 3 Capas | Los 17 dominios Nivel 1, curación oficial 4-Criterios (Nivel 2) y dominio vivo + SQLite FTS5 |
| **Capítulo 5** | Seguridad e Invariantes | Política de cero warnings, LTS/STS, escaneo estático sin ejecución, 5 escáneres y SLSA |
| **Capítulo 6** | Referencia de Comandos, TUI y Config | Especificación completa de los 8 `/amora*`, pestañas de `amora`, CLI `amora-core` y `settings.json` |
| **Capítulo 7** | Adaptadores de IA y Libertad de Modelo | Los 9 asistentes Tier-1, detección de doble señal, reconciliación SHA-256 y libertad de modelos |
| **Capítulo 8** | Registros de Decisión de Arquitectura | ADRs inmutables que documentan las decisiones fundamentales de Amora |
