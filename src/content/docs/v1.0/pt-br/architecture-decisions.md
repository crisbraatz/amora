---
title: Registros de Decisão de Arquitetura (ADRs)
description: Decisões arquiteturais imutáveis sobre o núcleo determinístico em TypeScript + Python 3, skills privadas em 3 camadas e sessões efêmeras com worktrees isolados.
version: v1.0
locale: pt-br
docSlug: architecture-decisions
chapter: 8
order: 8
---

> **Onde estamos na história**: Estes registros documentam as escolhas estruturais que fundamentam o runtime, o modelo de conhecimento e o isolamento de sessões da Amora.

## ADR `a7k2`: Núcleo Determinístico em TypeScript (Node LTS) + Ferramentas Python 3

- **Status**: Aceita · **Data**: 2027-01-02

### Decisão

- Implementar a CLI pública (`amora`) e o runtime determinístico (`amora-core`) em **TypeScript estrito para Node.js Active LTS (ESM nativo, zero dependências npm em runtime)**.
- Embutir o motor sem estado `skill-architect` (Python 3 stdlib + NVIDIA SkillSpector `v2.14.0`) e o indexador SQLite3 FTS5 sem LLM em `content/engine/`.
- Invocar binários externos (`git`, `python`, `uv`) estritamente via `execFile` com `shell: false`.

### Consequências

- Contratos JSON determinísticos com baixo consumo de tokens e zero superfície de dependências npm em runtime.

---

## ADR `c4m9`: Arquitetura Privada em 3 Camadas com Resolução por Superfície

- **Status**: Aceita · **Data**: 2027-01-02

### Decisão

- Manter **todas** as skills privadas ao motor: 17 domínios globais Nível 1, guias de stack Nível 2 no projeto (com cache espelho global de 30 dias) e domínio vivo Nível 3 em Markdown indexado localmente via SQLite3 FTS5 descartável.
- Registrar nos adaptadores de IA **exclusivamente os 8 comandos `/amora*`** — zero skills internas expostas e zero auto-dispatch.

### Consequências

- Zero poluição no menu do assistente e ativação precisa de disciplinas visuais ou de CLI conforme a superfície do projeto.

---

## ADR `f8p3`: Sessões Globais Efêmeras, Worktrees Isolados e Repositórios Concretos

- **Status**: Aceita · **Data**: 2027-01-02

### Decisão

- Armazenar sessões ativas, checkpoints, planos e `handoff.md` (limite de 8 KB) exclusivamente em `~/.amora/sessions/` e isolar worktrees em `~/.amora/worktrees/`.
- Proteger retomadas entre IAs com travas atômicas `claim-once` e apagar sessão e worktree imediatamente após a conclusão ou cancelamento.
- Bloquear auto-atualizações da CLI enquanto existir qualquer sessão aberta e prefixar artefatos modulares com IDs curtos não sequenciais de 4 caracteres.

### Consequências

- Repositórios contêm apenas resultados finais verificados, e sessões paralelas em múltiplas janelas de IA nunca colidem.
