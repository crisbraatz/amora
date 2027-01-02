---
title: Fluxo, Worktrees, Test Tiers Seletivos e Sessões entre IAs
description: Entrega em Três Atos, worktrees Git isolados, execução por ondas, test tiers fast/affected/full, máquina de estados formal e retomada claim-once entre IAs.
version: v1.0
locale: pt-br
docSlug: workflow-and-sessions
chapter: 3
order: 3
---

> **Onde estamos na história**: Depois de configurar o projeto, cada feature, task, fix ou atualização de stack passa pelo motor de entrega em Três Atos — executando em isolamento, verificando proporcionalmente e permitindo pausar ou trocar de assistente de IA a qualquer instante.

## 1. Ciclo de Entrega em Três Atos (Planejar Grande, Executar Pequeno)

```text
Ato 1 (Planejar)               Execução + Verificação           Ato 2 (Opcional)    Ato 3 (Entregar)
────────────────               ──────────────────────           ────────────────    ────────────────
Preflight e Contexto    ──▶    Worktree Git Isolado      ──▶    [UI_REVIEW]   ──▶   Sync Domínio L3
Plano em Ondas (DAG)           Portão `fast` por Onda           (snapshots ou       Rebase Seguro
Aprovação Única                Verificador Independente         preview local)      Política de Git
+ Escolha Revisão UI           (`affected` + Segurança)                             Limpeza Imediata
```

1. **Ato 1 — Planejar Grande**: Resolve apenas os guias relevantes para a superfície, cria um plano em ondas com `scope_files` disjuntos e critérios `Given / When / Then`, oferece uma única vez a escolha de revisão visual (`none`, `snapshots` ou `live_preview`) quando há mudança de UI e **aguarda aprovação explícita** antes de editar qualquer arquivo.
2. **Executar Pequeno**: Executa onda por onda em um worktree Git isolado (`~/.amora/worktrees/`), validando com o tier `fast` e salvando checkpoints sanitizados após cada onda.
3. **Verificação Independente (`VERIFYING`)**: Audita o `git diff` completo, roda o tier `affected` (ou `full`), executa scanners de segurança no diff, valida a pureza do repositório e realiza auditoria visual/WCAG/motion quando há UI.
4. **Ato 2 (Opcional) & Ato 3 (Entrega Limpa)**: Pausa em `UI_REVIEW` se solicitado, sincroniza a documentação viva de domínio, remove o item concluído do backlog, realiza rebase seguro e finaliza o Git conforme sua política — apagando imediatamente a sessão e o worktree temporário.

## 2. Tiers Seletivos de Teste (`fast`, `affected`, `full`)

Com um arquivo declarativo `<repo>/.amora/test-tiers.json`, o planejador calcula verificações proporcionais sem executar comandos arbitrários:

| Tier | Quando roda | O que executa |
| :--- | :--- | :--- |
| **`fast`** | Após cada onda | Checagens estáticas (`strict_zero` ou `no_new_warnings`), build/typecheck e testes unitários rápidos |
| **`affected`** | Verificador independente e PRs | Áreas afetadas pelo `git diff` + conjunto crítico **`smoke`**; escala para `full` automaticamente quando `shared_triggers` ou arquivos não mapeados mudam |
| **`full`** | Releases, tags e infraestrutura | 100% de todas as suítes, testes E2E e plataformas de sistema operacional |

## 3. Máquina de Estados Formal

```text
INIT ──▶ INTERVIEW ──▶ STACK_CURATION ──▶ PLAN_DRAFT ──▶ PLAN_APPROVED
                                                               │
                                                               ▼
COMPLETED ◀── L3_SYNC ◀── [UI_REVIEW] ◀── VERIFYING ◀──── EXECUTING
                              │               ▲
                              └───────────────┘ (ajustes)

Qualquer estado ativo ◀──▶ PAUSED · Não terminal ──▶ CANCELLED
```

- `UI_REVIEW` é bloqueado programaticamente quando `ui_review_mode === "none"`.
- Sair de `VERIFYING` exige 100% das tarefas e critérios marcados como `verified`.

## 4. Continuidade entre Assistentes de IA (`claim-once`)

Sessões abertas vivem fora do repositório em `~/.amora/sessions/<project-id>/<session-id>/` (`session.json`, `plan.json`, `checkpoints.jsonl` e `handoff.md` sanitizado com limite estrito de **8 KB UTF-8**).

Ao trocar de assistente (por exemplo, sair do **Claude Code** por limite de uso e continuar no **OpenAI Codex** ou **Google Antigravity**) com `/amora-session`:

1. **Liberação limpa (`released`)**: O novo assistente assume imediatamente a partir da próxima tarefa pendente.
2. **Conflito de trava ativa (`active`)**: Se a janela anterior parou abruptamente ou ainda está aberta, o motor impede tomada concorrente silenciosa até você confirmar explicitamente (`--force`).
