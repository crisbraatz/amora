---
title: Referência de Comandos, TUI, CLI e Configuração
description: Especificação completa dos 8 comandos /amora*, abas e atalhos da TUI amora, grupos JSON do amora-core e esquema de settings.json.
version: v1.0
locale: pt-br
docSlug: commands-reference
chapter: 6
order: 6
---

> **Onde estamos na história**: Referência técnica completa de todas as superfícies da Amora — os 8 comandos `/amora*`, a TUI sem flags `amora`, o motor JSON `amora-core` e o arquivo global `settings.json`.

## 1. Os 8 Comandos Canônicos `/amora*`

Cada comando tem **escopo único** e **zero redirecionamento automático** (a única ponte autorizada é escolher **Executar** em um item existente no `/amora-backlog`):

| Comando | Responsabilidade |
| :--- | :--- |
| **`/amora`** | Painel somente leitura: resumo do projeto, contagens de backlog (destacando fixes `high`), sessões ativas, stack e versões ou 5 projetos recentes. |
| **`/amora-config`** | Editor global de preferências para todos os projetos e assistentes de IA: perfil, idioma, estilo de explicação, estilo de perguntas, autonomia e política de Git. |
| **`/amora-project`** | Cria um novo projeto (`new`) com stack LTS/STS e identidade visual opcional ou adapta um repositório existente (`onboard`) em modo somente leitura. |
| **`/amora-backlog`** | Lista, adiciona, edita, remove ou executa (`Executar`) itens planejados de `feature`, `task` e `fix` (`high`/`medium`/`low`). |
| **`/amora-work`** | Entrega direta em Três Atos para criar, alterar ou remover `feature`, executar `task` ou diagnosticar e corrigir `fix`, limpando itens concluídos do backlog. |
| **`/amora-session`** | Gerencia continuidade entre IAs com exatamente duas ações: **Retomar** (`claim-once`) ou **Excluir** (apaga sessão e worktree). |
| **`/amora-update`** | Revisa versões da stack, aplica atualizações estáveis LTS/STS com provisionamento de SDK e checagem OSV-Scanner, e atualiza guias oficiais. |
| **`/amora-audit`** | Auditoria somente leitura de segurança, arquitetura e qualidade retornando achados priorizados de `fix` e `task` para aprovação no backlog. |

## 2. Aplicativo Interativo de Terminal (`amora`)

Execute **`amora`** sem argumentos em um terminal interativo:

| Aba | Função |
| :--- | :--- |
| **`1 Visão Geral`** | Dependências obrigatórias (`[OK]`/`[FALHA]`), assistentes conectados, projetos/sessões ativas e aviso de atualização |
| **`2 Diagnóstico`** | Diagnóstico completo, reparo do SkillSpector, reconciliação de adaptadores, limpeza de cache/worktrees e refresh FTS5 |
| **`3 Atualizar`** | Auto-atualização atômica verificada por SHA-256 com rollback; bloqueada se existir sessão aberta |
| **`4 Desinstalar`** | Remove apenas `~/.amora/`, links gerenciados e bloco no `PATH` (`Cancelar` como padrão; nunca toca repositórios) |

**Atalhos**: `Tab` / `Shift+Tab` / `←` `→` / `1`–`4` alternam abas · `Enter` confirma · `Esc` volta/sai · `q` / `Ctrl+C` encerra.

## 3. CLI Determinística Interna (`amora-core`)

Retorna sempre JSON determinístico (`{ "ok": true, "data": ... }` ou `{ "ok": false, "error": "..." }`):

`preflight` · `env-check` · `adapters` · `settings` · `project` · `context` · `l3-index` · `backlog` · `session` · `worktree` · `catalog` · `skill-architect` · `security` · `test-tiers`.

## 4. Esquema de Configurações Globais (`~/.amora/settings.json`)

```json
{
  "schema_version": "1.0",
  "onboarding_completed": true,
  "profile": {
    "persona": "developer",
    "language": "pt-BR",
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
