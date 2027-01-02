---
title: Seguridad e Invariantes de Ingeniería
description: Política de cero warnings y LTS/STS, escaneo estático sin ejecución, sanitización de secretos, 5 escáneres bajo demanda, pureza y procedencia SLSA.
version: v1.0
locale: es
docSlug: security-and-invariants
chapter: 5
order: 5
---

> **Dónde estamos en la historia**: Una gran experiencia de desarrollo no sirve si el código filtra secretos o introduce vulnerabilidades. Este capítulo detalla las capas de defensa aplicadas por Amora.

## 1. Las Cuatro Invariantes Innegociables

1. **Warnings como Errores (`strict_zero` y `no_new_warnings`)**: Proyectos nuevos exigen **0 warnings**; repositorios heredados adoptados con `onboard` aplican `no_new_warnings` para no exigir refactorizaciones ajenas a la entrega.
2. **Solo Versiones Estables LTS / STS**: Los canales preliminares (`alpha`, `beta`, `rc`, `preview`, `canary`, `next`, `nightly`) se bloquean programáticamente.
3. **Cualquier Idioma en el Chat, `en-US` Estricto en Disco**: Conversas en tu idioma mientras código, commits, pruebas, backlog y docs de dominio se mantienen en `en-US`.
4. **Agnosticismo Total**: El núcleo nunca fija proveedores cloud, forjas Git, frameworks ni versiones de modelos de IA.

## 2. Protección de Runtime, Curación Sin Ejecución y Redacción de Secretos

- Ningún script externo se ejecuta durante la curación; todas las fuentes pasan **NVIDIA SkillSpector `v2.14.0` (`--no-llm`)**.
- Todos los binarios externos se invocan con `execFile` (`shell: false`), protección contra path traversal y persistencia atómica con lockdir.
- Claves privadas, tokens, JWTs y credenciales en URLs se redactan automáticamente antes de escribir checkpoints, handoffs o ítems del backlog.

## 3. Cinco Escáneres de Seguridad Bajo Demanda (`amora-core security`)

| Escáner | Categoría | Cuándo se activa | Función |
| :--- | :--- | :--- | :--- |
| **Gitleaks** | Secretos | Todos los repositorios | Detecta claves, tokens y credenciales filtradas |
| **OSV-Scanner** | SCA / CVEs | Lockfiles y manifiestos | Analiza vulnerabilidades conocidas en dependencias |
| **Opengrep** | SAST | Código fuente (30+ lenguajes) | Análisis estático open-source sin cuentas ni telemetría |
| **Trivy** | Contenedores e IaC | Dockerfiles, Compose, Terraform, K8s | Audita imágenes base e infraestructura como código |
| **Zizmor** | Workflows CI | `.github/workflows/*.yml` | Detecta inyección, tags sin SHA y permisos excesivos en Actions |

## 4. Pureza de Repositorio e Integridad SLSA

`validate-purity` verifica que `<repo>/.amora/` contenga únicamente artefactos concretos commitables, y los paquetes de release incluyen `checksums.sha256` y **SLSA Build Provenance Attestations** verificados antes de instalar o actualizar.
