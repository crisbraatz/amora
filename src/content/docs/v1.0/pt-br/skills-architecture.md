---
title: Arquitetura Privada de Conhecimento em 3 Camadas
description: Os 17 domínios universais de Nível 1, curadoria oficial 4-Critérios com cache espelho de 30 dias (Nível 2) e domínio vivo em Markdown com SQLite3 FTS5 (Nível 3).
version: v1.0
locale: pt-br
docSlug: skills-architecture
chapter: 4
order: 4
---

> **Onde estamos na história**: Em vez de obrigar você a garimpar pacotes de prompts não verificados em rankings públicos, a Amora organiza o conhecimento técnico em três camadas privadas com carregamento seletivo.

## 1. Zero Skills Internas Expostas

A Amora **nunca** polui o menu do seu assistente de IA com skills internas. Apenas os **8 comandos `/amora*`** ficam visíveis; o motor resolve em segundo plano exatamente quais guias correspondem à superfície e tarefa atuais.

## 2. Nível 1 — 17 Domínios Universais Agnósticos de Tecnologia

Ficam apenas na instalação global (`~/.amora/skills/level-1/`) e nunca entram no repositório do projeto:

- **12 domínios centrais (todas as superfícies)**: engenharia de requisitos, arquitetura de software, segurança, testes, qualidade e revisão de código, depuração e recuperação, observabilidade e confiabilidade, performance, modelagem e persistência de dados, engenharia Git, documentação técnica e engenharia de release.
- **2 domínios por superfície**: contratos de API/interface e acessibilidade WCAG 2.2 AA / ergonomia de CLI.
- **3 domínios visuais (apenas superfícies gráficas `web`, `mobile-native`, `desktop`)**: craft visual Anti-AI-Slop, design de movimento em GPU com `prefers-reduced-motion` e identidade de marca opcional (`brand-identity`).

## 3. Nível 2 — Curadoria Oficial de Stack (`skill-architect`)

Cobre as tecnologias específicas do repositório em `<repo>/.amora/skills/level-2/<skill-name>/`, usando uma política rígida de **4 Critérios** com **proibição absoluta de leaderboards ou rankings de popularidade**:

1. **C1 · Mantenedor Oficial**: Guia publicado diretamente pela organização mantenedora da tecnologia.
2. **C2 · Empresa Referência com Prova**: Publicação de empresa reconhecida na área com evidência verificável.
3. **C3 · Especialista de Destaque com Prova**: Autor individual com prova verificável de afiliação e distinção.
4. **C4 · Documentação Oficial Canônica**: Documentação oficial sintetizada para lacunas não cobertas por C1–C3.

- **Aprovação obrigatória** em apenas 3 momentos (`/amora-project`, introdução de nova tecnologia em `/amora-work` ou `/amora-backlog`, e queda de cobertura no `/amora-update`). Referências obsoletas são removidas silenciosamente quando uma dependência sai do projeto.
- **Segurança estática sem execução**: Toda fonte passa por pré-checagens e pelo **NVIDIA SkillSpector `v2.14.0` (`--no-llm`)** antes de ser gravada.
- **Catálogo espelho de 30 dias**: Guias validados ficam em cache global com TTL fixo de 30 dias e verificação SHA-256.

## 4. Nível 3 — Domínio Vivo de Negócio + SQLite3 FTS5 Sem LLM

- **Fonte de verdade versionada (`en-US`)**: `<repo>/.amora/skills/level-3/business-domain/SKILL.md` com módulos de features (`references/features/`) e ADRs (`references/decisions/`).
- **Índice local descartável**: Indexado deterministicamente com SQLite3 FTS5 (`porter unicode61`, BM25) em `~/.amora/cache/<project-id>/` por hash de worktree — reconstruído atomicamente apenas quando o SHA-256 do Markdown muda.
