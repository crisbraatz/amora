---
title: Experiencia Adaptativa, Marca y Ciclo de Vida de Proyectos
description: Perfiles de comunicación no desarrollador y desarrollador, proyectos nuevos vs. existentes, identidad de marca, craft visual y backlog de 3 tipos.
version: v1.0
locale: es
docSlug: audience-and-experience
chapter: 2
order: 2
---

> **Dónde estamos en la historia**: Con Amora instalada, este capítulo explica cómo adapta su comunicación a tu perfil, inicia o adopta repositorios con seguridad, aplica craft visual y organiza tareas en un backlog ligero de 3 tipos.

## 1. Dos Perfiles de Comunicación, Un Mismo Estándar de Calidad

| Aspecto | `non_developer` | `developer` |
| :--- | :--- | :--- |
| **Público** | Creadores de producto, fundadores, diseñadores y personas que empiezan | Ingenieros de software, tech leads, arquitectos y equipos full-stack |
| **Vocabulario** | Consecuencias claras y comportamiento del producto, sin jerga de Git o terminal | Racional técnico directo, radio de impacto, contratos, versiones y ramas |
| **Aprobación de guías** | Resumen claro sobre qué cubren las referencias oficiales | Tabla estructurada (`Categoría · Área · Fuente oficial · Estado`) |
| **Rigor interno** | **100% idéntico** — LTS/STS, cero warnings, escáneres de seguridad y pruebas | **100% idéntico** — LTS/STS, cero warnings, escáneres de seguridad y pruebas |

## 2. Proyecto Nuevo (`new`) vs. Repositorio Existente (`onboard`)

- **Nuevo proyecto (`new`)**: Alinea propósito, superficies y escala, ofrece identidad de marca opcional antes del scaffold, propone versiones estables LTS/STS y genera un **scaffold puro** con `0` warnings (`strict_zero`), pruebas iniciales, seguridad validada y `git init` automático si no existe.
- **Adaptar existente (`onboard`)**: Lectura **100% en solo lectura y sin juicios** — respeta versiones legadas hasta que ejecutes `/amora-update`, configura la política `no_new_warnings` para impedir nuevos warnings sin exigir limpieza heredada y construye la memoria viva del proyecto.

## 3. Craft Visual, Accesibilidad y Movimiento Fluido

En superficies gráficas (`web`, `mobile-native`, `desktop`), Amora activa automáticamente **Craft Visual Anti-AI-Slop**, **Accesibilidad WCAG 2.2 AA** (`>= 4.5:1` texto, foco visible y navegación completa por teclado) y **Movimiento Fluido en GPU** respetando siempre `prefers-reduced-motion: reduce`.

## 4. Backlog Ligero de 3 Tipos (`/amora-backlog`)

| Tipo | Directorio | Criticidad | Propósito |
| :--- | :--- | :--- | :--- |
| **`feature`** | `.amora/backlog/features/<id>-<slug>.md` | Ninguna | Capacidades de producto y requisitos de negocio |
| **`task`** | `.amora/backlog/tasks/<id>-<slug>.md` | Ninguna | Deuda técnica, refactorización, rendimiento, CI o arquitectura |
| **`fix`** | `.amora/backlog/fixes/<id>-<slug>.md` | **`high` · `medium` · `low`** | Errores confirmados y vulnerabilidades de seguridad |

`/amora-backlog` es el **único puente autorizado** para lanzar una entrega (**Ejecutar**) directamente desde un ítem planificado, eliminándolo automáticamente al completar.
