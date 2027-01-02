---
title: Instalação e Primeiros Passos
description: Pré-requisitos, política de runtimes compartilhados, instaladores de 1 comando para macOS/Linux e Windows, onboarding em 3 passos e a TUI amora.
version: v1.0
locale: pt-br
docSlug: getting-started
chapter: 1
order: 1
---

> **Onde estamos na história**: Antes do seu primeiro comando `/amora*`, a Amora valida um runtime local verificado, conecta seus assistentes de IA instalados automaticamente e registra suas preferências globais uma única vez.

## 1. Pré-requisitos Obrigatórios

A Amora é totalmente agnóstica às linguagens e frameworks que você utiliza (TypeScript, .NET, Python, Go, Rust, Swift, Kotlin, Flutter, Java e outros). Para manter sua própria pegada enxuta em macOS, Linux e Windows, depende apenas de cinco componentes base:

| Dependência | Requisito | Por que a Amora precisa |
| :--- | :--- | :--- |
| **Git** | `>= 2.25.0` (estável) | Inspeção de repositórios, branches e sandboxes isolados com `git worktree` |
| **Node.js** | Active LTS `>= 26.0.0` (estável) | Executa a TUI `amora` empacotada e o motor determinístico `amora-core` |
| **Python 3** | `>= 3.9.0` (estável, com `sqlite3` FTS5) | Executa o motor de curadoria `skill-architect` e o índice FTS5 local descartável |
| **`uv`** | Última estável | Provisiona e isola o NVIDIA SkillSpector fixado sem poluir o Python do sistema |
| **NVIDIA SkillSpector** | Fixado em `v2.14.0` (`--no-llm`) | Varredura estática sem execução de toda fonte externa antes da curadoria (instalado via `uv`) |

### Política de Runtimes Compartilhados do Sistema

- **Runtimes compartilhados (`git`, `node`, `python`)**: A Amora **nunca** atualiza silenciosamente runtimes compartilhados do SO durante instalação ou auto-atualização, evitando quebrar outros projetos na máquina. Se algo estiver faltando ou desatualizado, o instalador e a aba **Doctor** exibem instruções exatas.
- **Ferramentas próprias da Amora (`skillspector` via `uv`, scanners em `~/.amora/tools/`)**: Instaladas e reparadas automaticamente em caminhos isolados.
- **SDKs de projeto no `/amora-project` e `/amora-update`**: Quando você cria um projeto ou aprova um upgrade de stack, a Amora provisiona o SDK local correspondente automaticamente.

## 2. Instalação em Um Comando

### macOS e Linux (`installers/install.sh`)

```sh
curl -fsSL https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.sh | sh
```

1. Escrito em POSIX `sh` estrito (`set -eu`, validado com `shellcheck -s sh` em todo CI).
2. Verifica pré-requisitos e instala `uv` + NVIDIA SkillSpector `v2.14.0` se necessário.
3. Baixa `release-manifest.json` e `amora-v<version>-posix.tar.gz`, valida o **SHA-256** antes de extrair e bloqueia versões pré-release.
4. Instala em `~/.amora/` (ou `$AMORA_HOME`), cria os executáveis em `~/.amora/bin/`, atualiza o `PATH` de forma idempotente e conecta os assistentes de IA detectados.

### Windows (`installers/install.ps1`)

```powershell
irm https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.ps1 | iex
```

1. Compatível com **Windows PowerShell 5.1+** (TLS 1.2) e **PowerShell 7+**.
2. Ignora automaticamente stubs `WindowsApps\python*.exe` da Microsoft Store ao detectar o Python 3.
3. Verifica o SHA-256 de `amora-v<version>-windows.zip`, gera `amora.cmd` e `amora-core.cmd`, atualiza o `PATH` do usuário e conecta os assistentes detectados.

### Variáveis de Ambiente

| Variável | Padrão | Finalidade |
| :--- | :--- | :--- |
| `AMORA_HOME` | `~/.amora` (`%USERPROFILE%\.amora`) | Diretório global personalizado de instalação |
| `AMORA_RELEASE_BASE_URL` | URL de release mais recente no GitHub | Espelho interno ou servidor HTTP local para pacotes |
| `AMORA_DISABLE_UPDATE_CHECK` | não definida (`0`) | Defina como `1` para desativar checagem remota em ambientes offline |
| `AMORA_NO_MODIFY_PATH` | `0` | Defina como `1` para não alterar perfis de shell ou `PATH` |
| `NO_COLOR` | não definida | Desativa cores ANSI na TUI `amora` |

## 3. Onboarding Adaptativo em 3 Passos

Na primeira vez que você rodar qualquer `/amora*` dentro de um assistente de IA, a Amora executa uma configuração global rápida em **3 passos**:

1. **Idioma de conversa**: Detectado automaticamente a partir da sua mensagem ou do idioma do sistema operacional, persistido imediatamente.
2. **Perfil de experiência**: Escolha entre **`Não desenvolvedor`** (linguagem cotidiana sem jargões) ou **`Desenvolvedor`** (precisão técnica direta).
3. **Preferências de trabalho**: Aceite os padrões recomendados em 1 clique ou personalize estilo de explicação, ritmo de perguntas, autonomia e política de Git ao finalizar.

## 4. O Aplicativo Interativo de Terminal (`amora`)

Abra qualquer terminal e execute **`amora`** sem flags para abrir a interface em tela cheia (com localização automática em `pt-BR`, `en-US` e `es`, e suporte completo a `NO_COLOR`):

- **Aba `1 Visão Geral`**: Versão instalada, status `[OK]`/`[FALHA]` das 5 dependências, assistentes conectados, projetos/sessões ativas e aviso de atualização estável.
- **Aba `2 Diagnóstico`**: Diagnóstico determinístico completo, reparo automático do SkillSpector, reconciliação de adaptadores de IA, limpeza de entradas expiradas/worktrees órfãos e atualização do índice FTS5.
- **Aba `3 Atualizar`**: Atualização atômica verificada por SHA-256 com rollback automático — bloqueada automaticamente se houver qualquer sessão aberta.
- **Aba `4 Desinstalar`**: Confirmação segura em 2 passos (`Cancelar` por padrão) que remove apenas `~/.amora/`, links gerenciados e bloco no `PATH` — **sem nunca tocar nos seus projetos**.
