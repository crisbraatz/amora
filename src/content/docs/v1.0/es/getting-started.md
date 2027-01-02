---
title: Instalación y Primeros Pasos
description: Prerrequisitos, política de runtimes compartidos, instaladores de 1 comando para macOS/Linux y Windows, onboarding en 3 pasos y la TUI amora.
version: v1.0
locale: es
docSlug: getting-started
chapter: 1
order: 1
---

> **Dónde estamos en la historia**: Antes de ejecutar tu primer comando `/amora*`, Amora valida un entorno local verificado, conecta tus asistentes de IA instalados y guarda tus preferencias globales una sola vez.

## 1. Prerrequisitos Obligatorios

Amora es agnóstica a los lenguajes y frameworks con los que construyes. Para mantener una huella mínima en macOS, Linux y Windows, solo requiere cinco componentes base:

| Dependencia | Requisito | Por qué la necesita Amora |
| :--- | :--- | :--- |
| **Git** | `>= 2.25.0` (estable) | Inspección de repositorios, ramas y entornos aislados con `git worktree` |
| **Node.js** | Active LTS `>= 26.0.0` (estable) | Ejecuta la TUI `amora` y el núcleo determinista `amora-core` |
| **Python 3** | `>= 3.9.0` (estable, con `sqlite3` FTS5) | Ejecuta el motor de curación `skill-architect` y el índice local FTS5 |
| **`uv`** | Última estable | Aprovisiona y aísla NVIDIA SkillSpector sin alterar el Python del sistema |
| **NVIDIA SkillSpector** | Fijado en `v2.14.0` (`--no-llm`) | Análisis estático sin ejecución de cada fuente externa antes de curarla |

## 2. Instalación en Un Solo Comando

### macOS y Linux (`installers/install.sh`)

```sh
curl -fsSL https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.sh | sh
```

Escrito en POSIX `sh` estricto (`set -eu`), verifica los prerrequisitos, instala `uv` y SkillSpector `v2.14.0`, valida el **SHA-256** del archivo antes de extraerlo, bloquea versiones preliminares y enlaza tus asistentes de IA.

### Windows (`installers/install.ps1`)

```powershell
irm https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.ps1 | iex
```

Compatible con **Windows PowerShell 5.1+** (TLS 1.2) y **PowerShell 7+**, ignora los stubs `WindowsApps\python*.exe`, valida SHA-256, configura `PATH` del usuario y conecta tus asistentes de IA.

### Variables de Entorno

| Variable | Valor por defecto | Propósito |
| :--- | :--- | :--- |
| `AMORA_HOME` | `~/.amora` (`%USERPROFILE%\.amora`) | Directorio global personalizado |
| `AMORA_RELEASE_BASE_URL` | Release más reciente en GitHub | Espejo interno o servidor HTTP local |
| `AMORA_DISABLE_UPDATE_CHECK` | `0` | `1` para desactivar comprobaciones remotas en entornos sin conexión |
| `AMORA_NO_MODIFY_PATH` | `0` | `1` para no modificar perfiles de shell ni `PATH` |
| `NO_COLOR` | sin definir | Desactiva colores ANSI en la TUI `amora` |

## 3. Onboarding Adaptativo en 3 Pasos

Al ejecutar tu primer `/amora*`, Amora realiza una configuración global breve: (1) confirma tu idioma de conversación detectado del sistema, (2) elige perfil **`No desarrollador`** o **`Desarrollador`** y (3) confirma o ajusta estilo de explicación, ritmo de preguntas, autonomía y política de Git.

## 4. Aplicación Interactiva de Terminal (`amora`)

Ejecuta **`amora`** sin argumentos en cualquier terminal para abrir las 4 pestañas (`1 Resumen`, `2 Diagnóstico`, `3 Actualizar`, `4 Desinstalar`) con localización automática en `es`, `pt-BR` y `en-US`, actualización atómica protegida contra sesiones abiertas y desinstalación limpia que nunca toca tus repositorios.
