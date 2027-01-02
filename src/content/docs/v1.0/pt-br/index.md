---
title: Visão Geral da Documentação
description: Filosofia do sistema, núcleo determinístico versus raciocínio de IA e topologia global versus repositório na Amora.
version: v1.0
locale: pt-br
docSlug: index
order: 0
---

Boas-vindas à documentação técnica oficial da **Amora** (*A melhor amiga de quem desenvolve.*).

Este guia segue uma narrativa lógica de ponta a ponta — da primeira instalação até a verificação da cadeia de suprimentos.

## O Problema de Engenharia que a Amora Resolve

Assistentes modernos de código com IA geram trechos rapidamente em sessões curtas, mas ficam frágeis em entregas reais de várias horas ou dias:

1. **Dependência de um Único Assistente e Perda de Contexto**: Atingir limite de uso ou trocar de editor no meio de uma feature faz você repetir decisões e reexplicar diffs inacabados do zero.
2. **Qualidade Inconsistente e Prompts Não Auditados**: Depender de pacotes de prompts informais ou rankings de popularidade introduz riscos de prompt injection, APIs obsoletas, versões instáveis e telas genéricas.
3. **Poluição do Repositório**: Deixar planos temporários, rascunhos, estado de sessão ou branches quebradas no repositório degrada o histórico Git e atrapalha a colaboração.
4. **Desalinhamento com o Público**: Pessoas não desenvolvedoras sofrem com jargões de terminal e Git, enquanto engenharia sênior precisa de planos concisos, análise de impacto, tiers seletivos de teste e portões determinísticos de segurança.

A Amora resolve os quatro problemas separando claramente **um motor local determinístico** (que cuida de estado, isolamento e segurança) do **raciocínio do assistente de IA** que você escolher.

## Filosofia Arquitetural: Núcleo Determinístico vs. Raciocínio de IA

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     Camada de Raciocínio de IA (Qualquer IA)               │
│   Claude Code · Codex · Antigravity · Cursor · Windsurf · OpenCode         │
│   GitHub Copilot · Roo Code · Cline                                        │
│                                                                            │
│   • 8 comandos /amora* de escopo único (zero skills internas expostas)     │
│   • 3 protocolos internos concisos de orquestração                         │
│   • Carregamento seletivo de guias Nível 1 / Nível 2 / Nível 3             │
└──────────────────────────────────┬─────────────────────────────────────────┘
                                   │ CLI JSON estrito (shell: false)
┌──────────────────────────────────▼─────────────────────────────────────────┐
│                   Núcleo Determinístico (`amora-core`)                     │
│   TypeScript (Node.js Active LTS >= 26, zero dependências npm em runtime)  │
│   + Python 3 stdlib (`sqlite3` FTS5 + motor embutido `skill-architect`)    │
│                                                                            │
│   • Escritas atômicas e locks multiplataforma • Ciclo de worktrees Git     │
│   • Máquina de estados e retomada claim-once  • Planejador de test tiers   │
│   • Sanitização de segredos antes de salvar   • Scanners sob demanda       │
│   • Reconciliação SHA-256 de 9 adaptadores    • Validação de pureza        │
└────────────────────────────────────────────────────────────────────────────┘
```

Modelos de linguagem não devem depender de "boa vontade" para respeitar locks, verificar hashes SHA-256, limpar worktrees órfãos ou ocultar tokens vazados. A Amora move todas as invariantes críticas para código determinístico e deixa a IA focada em produto, arquitetura, código e testes.

## Topologia Global vs. Repositório

Cada arquivo criado pela Amora pertence estritamente a uma de duas fronteiras limpas:

```text
~/.amora/                                        (Global — nunca commitado)
├── manifest.json                                Versão instalada e SHA-256 do pacote
├── settings.json                                Perfil, idioma, autonomia e política de Git
├── projects.json                                Repositórios registrados na máquina
├── adapters.json                                Assistentes conectados + registro SHA-256
├── update-check.json                            Cache diário de checagem de versão
├── bin/                                         Executáveis (`amora`, `amora-core`)
├── runtime/                                     TUI empacotada + núcleo determinístico
├── tools/                                       Scanners de segurança verificados por SHA-256
├── engine/                                      Motor de curadoria, indexador FTS5 e protocolos
├── skills/level-1/                              17 domínios universais agnósticos de stack
├── commands/                                    8 definições canônicas de comandos /amora*
├── catalog/level-2/                             Cache espelho completo de 30 dias
├── cache/<project-id>/l3-index-<hash>.sqlite    Índice FTS5 local descartável por worktree
├── sessions/<project-id>/<session-id>/          Checkpoints efêmeros (apagados ao concluir)
└── worktrees/<project-id>/<session-id>/         Worktree Git isolado (apagado ao concluir)

<repo>/.amora/                                   (Commitado — apenas artefatos finais)
├── project.json                                 Superfícies, stack, política de warnings e remoto
├── test-tiers.json                              Configuração declarativa de test tiers
├── backlog/                                     Features, tasks e fixes priorizados
└── skills/
    ├── level-2/<skill-name>/                    Guias oficiais curados da stack do projeto
    └── level-3/business-domain/                 Domínio vivo em Markdown (fonte de verdade)
```

## Sequência de Leitura (Capítulos 1–8)

| Capítulo | Guia | Conteúdo |
| :--- | :--- | :--- |
| **Capítulo 1** | Instalação e Primeiros Passos | Pré-requisitos, instaladores macOS/Linux e Windows, variáveis de ambiente, onboarding e TUI `amora` |
| **Capítulo 2** | Experiência Adaptativa e Ciclo de Vida | Perfis `non_developer` e `developer`, `new` vs. `onboard`, marca/craft visual e backlog de 3 tipos |
| **Capítulo 3** | Fluxo, Worktrees e Sessões entre IAs | Entrega em 3 Atos, worktrees isolados, test tiers seletivos, máquina de estados e `claim-once` |
| **Capítulo 4** | Arquitetura Privada de 3 Camadas | Os 17 domínios Nível 1, curadoria oficial 4-Critérios (Nível 2) e domínio vivo + SQLite FTS5 (Nível 3) |
| **Capítulo 5** | Segurança e Invariantes | Política de zero warnings, LTS/STS, análise estática sem execução, 5 scanners sob demanda e SLSA |
| **Capítulo 6** | Referência de Comandos, TUI e Config | Especificação completa dos 8 `/amora*`, abas da TUI `amora`, CLI `amora-core` e `settings.json` |
| **Capítulo 7** | Adaptadores de IA e Liberdade de Modelo | Os 9 assistentes Tier-1, detecção por sinal duplo, reconciliação SHA-256 e liberdade de modelos |
| **Capítulo 8** | Decisões de Arquitetura (ADRs) | Registros imutáveis das principais escolhas técnicas da Amora |
