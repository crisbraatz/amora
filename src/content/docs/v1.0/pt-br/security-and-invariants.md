---
title: Segurança e Invariantes de Engenharia
description: Política estrita de zero warnings e LTS/STS, varredura estática sem execução, sanitização de segredos, 5 scanners sob demanda, pureza e proveniência SLSA.
version: v1.0
locale: pt-br
docSlug: security-and-invariants
chapter: 5
order: 5
---

> **Onde estamos na história**: Experiência fluida não basta se o código gerado vazar segredos, instalar pacotes vulneráveis ou falhar na cadeia de suprimentos. Este capítulo detalha as camadas de defesa aplicadas pela Amora.

## 1. As Quatro Invariantes Inegociáveis

1. **Warnings como Erros (`strict_zero` e `no_new_warnings`)**: Projetos novos exigem **0 warnings**. Projetos legados adotados via `onboard` usam `no_new_warnings` para barrar novos warnings sem forçar refatorações fora de escopo.
2. **Apenas Versões Estáveis LTS / STS**: Canais pré-release (`alpha`, `beta`, `rc`, `preview`, `canary`, `next`, `nightly`) são bloqueados programaticamente. Repositórios legados preservam suas versões até você rodar `/amora-update`.
3. **Qualquer Idioma no Chat, `en-US` Estrito no Disco**: Você conversa no idioma que preferir enquanto código, commits, testes, backlog e docs de domínio permanecem padronizados em `en-US`.
4. **Agnosticismo Total**: O núcleo nunca fixa nuvens, forjas Git, frameworks de UI ou versões específicas de modelos de IA.

## 2. Segurança Estática Sem Execução e Proteção de Runtime

- **Curadoria sem execução**: Nenhum script externo é executado durante descoberta ou curadoria; pré-checagens bloqueiam symlinks, binários compilados e agregadores de ranking, seguidas por **NVIDIA SkillSpector `v2.14.0` (`--no-llm`)**.
- **Subprocessos e arquivos seguros**: Todos os executáveis rodam via `execFile` com `shell: false`, validação rígida contra path traversal e persistência atômica (`temp` + `fsync` + `rename` com lockdir).
- **Sanitização pré-persistência**: Chaves privadas, tokens de API, JWTs, headers `Bearer` e senhas em URLs são redigidos deterministicamente antes de gravar checkpoints, handoffs ou backlog.

## 3. Cinco Scanners de Segurança Sob Demanda (`amora-core security`)

A Amora ativa **somente os scanners aplicáveis ao repositório**, reaproveitando binários do `PATH` ou baixando versões verificadas por SHA-256 em `~/.amora/tools/`:

| Scanner | Categoria | Quando ativa | Função |
| :--- | :--- | :--- | :--- |
| **Gitleaks** | Segredos | Todos os repositórios | Detecta segredos, chaves e tokens vazados em diffs e no repo |
| **OSV-Scanner** | SCA / CVEs | Lockfiles e manifestos | Analisa vulnerabilidades conhecidas em dependências |
| **Opengrep** | SAST | Código-fonte (30+ linguagens) | Análise estática open-source sem login nem telemetria |
| **Trivy** | Containers & IaC | Dockerfiles, Compose, Terraform, K8s | Audita imagens base e infraestrutura como código |
| **Zizmor** | Workflows CI | `.github/workflows/*.yml` | Detecta injeção, tags sem pin de SHA e permissões excessivas no Actions |

## 4. Pureza de Repositório e Integridade de Release (SLSA)

- **`validate-purity`**: Garante que `<repo>/.amora/` contenha apenas artefatos finais commitáveis — rejeitando sessões temporárias, worktrees, arquivos `.sqlite`, skills Nível 1 ou symlinks.
- **Releases com Proveniência SLSA**: Pacotes autossuficientes trazem `checksums.sha256`, `release-manifest.json` e **SLSA Build Provenance Attestations** verificados antes de instalar ou atualizar.
