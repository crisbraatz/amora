---
title: Adaptadores de IA e Liberdade de Modelo
description: Os 9 assistentes de IA Tier-1 suportados, caminhos globais, detecção por sinal duplo, reconciliação SHA-256 e total liberdade de escolha de modelos.
version: v1.0
locale: pt-br
docSlug: adapters-and-models
chapter: 7
order: 7
---

> **Onde estamos na história**: A Amora funciona de forma integrada nos principais assistentes de código com IA sem prender você a um único fornecedor, editor ou modelo.

## 1. Assistentes de IA Suportados (9 Provedores Tier-1)

A Amora registra **exclusivamente os 8 comandos canônicos `/amora*`** em cada assistente detectado e rastreia o hash SHA-256 de cada arquivo gerenciado em `~/.amora/adapters.json`:

| ID | Assistente de IA | Formato | Caminho Global |
| :--- | :--- | :--- | :--- |
| `claude` | **Claude Code** | `command_md` | `~/.claude/commands/<cmd>.md` |
| `codex` | **OpenAI Codex** | `command_md` | `~/.codex/prompts/<cmd>.md` |
| `antigravity` | **Google Antigravity** | `skill_entrypoint_md` | `~/.gemini/config/skills/<cmd>/SKILL.md` |
| `cursor` | **Cursor** | `command_md` | `~/.cursor/commands/<cmd>.md` |
| `windsurf` | **Windsurf** | `command_md` | `~/.codeium/windsurf/global_workflows/<cmd>.md` |
| `opencode` | **OpenCode** | `command_md` | `$XDG_CONFIG_HOME/opencode/commands/<cmd>.md` |
| `copilot` | **GitHub Copilot** | `skill_entrypoint_md` | `~/.copilot/skills/<cmd>/SKILL.md` |
| `roo` | **Roo Code** | `command_md` | `~/.roo/commands/<cmd>.md` |
| `cline` | **Cline** | `command_md` | `~/.cline/workflows/<cmd>.md` |

## 2. Detecção por Sinal Duplo e Reconciliação SHA-256

1. **Presença confiável**: Detecta assistentes por binários no `PATH`, aplicativos desktop, extensões de IDE ou configurações existentes — evitando falsos positivos com pastas vazias.
2. **Conexão automática**: Instalar um novo assistente meses depois faz com que ele seja conectado automaticamente na próxima execução.
3. **Reparo atômico por SHA-256**: Restaura arquivos corrompidos ou desatualizados e remove arquivos obsoletos de versões anteriores sem tocar configurações pessoais do usuário.

## 3. Liberdade Total de Modelos

A Amora não guarda configuração de modelo em `~/.amora/settings.json`: escolha qualquer modelo diretamente no seu cliente de IA. Novos lançamentos de modelos funcionam no primeiro dia sem nenhuma atualização de configuração.
