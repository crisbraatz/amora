---
title: Arquitectura Privada de Conocimiento en 3 Capas
description: Los 17 dominios universales Nivel 1, curación oficial de 4 Criterios con catálogo de 30 días (Nivel 2) y dominio vivo en Markdown con SQLite3 FTS5 (Nivel 3).
version: v1.0
locale: es
docSlug: skills-architecture
chapter: 4
order: 4
---

> **Dónde estamos en la historia**: En lugar de buscar paquetes de prompts sin auditar en rankings públicos, Amora estructura el conocimiento técnico en tres capas privadas con carga selectiva.

## 1. Cero Skills Internas Expuestas

Solo los **8 comandos canónicos `/amora*`** aparecen en tu asistente de IA. El motor selecciona automáticamente los módulos mínimos necesarios según la superficie y la tarea.

## 2. Nivel 1 — 17 Dominios Universales Agnósticos de Tecnología

Almacenados globalmente en `~/.amora/skills/level-1/` (nunca en tus repositorios):

- **12 dominios base (todas las superficies)**: ingeniería de requisitos, arquitectura de software, seguridad, pruebas, calidad y revisión de código, depuración y recuperación, observabilidad y fiabilidad, rendimiento, modelado y persistencia de datos, ingeniería Git, documentación técnica y entregas/releases.
- **2 dominios por superficie**: contratos de API/interfaz y accesibilidad WCAG 2.2 AA / ergonomía CLI.
- **3 dominios visuales (solo superficies gráficas)**: craft visual Anti-AI-Slop, diseño de movimiento en GPU con `prefers-reduced-motion` e identidad de marca opcional (`brand-identity`).

## 3. Nivel 2 — Curación Oficial de Stack (`skill-architect`)

Cubre las tecnologías concretas de tu proyecto en `<repo>/.amora/skills/level-2/` bajo una política estricta de **4 Criterios** que **prohíbe rankings de popularidad**:

1. **C1 · Mantenedor Oficial** · 2. **C2 · Empresa Referencia con Prueba** · 3. **C3 · Experto Distinguido con Prueba** · 4. **C4 · Documentación Oficial Canónica**.

Toda fuente externa pasa controles estáticos sin ejecución mediante **NVIDIA SkillSpector `v2.14.0` (`--no-llm`)**, exige aprobación humana en solo 3 momentos autorizados (`/amora-project`, nueva tecnología en `/amora-work`/`/amora-backlog`, o pérdida de cobertura en `/amora-update`) y se refleja en un catálogo global con TTL fijo de 30 días.

## 4. Nivel 3 — Dominio Vivo de Negocio + SQLite3 FTS5 sin LLM

Markdown versionado en `en-US` dentro de `<repo>/.amora/skills/level-3/business-domain/` (overview, especificaciones de funcionalidades y ADRs) indexado localmente sin LLM mediante SQLite3 FTS5 (`porter unicode61`, BM25) fuera del repositorio.
