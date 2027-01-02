---
title: Experiência Adaptativa, Marca e Ciclo de Vida de Projetos
description: Perfis de comunicação não desenvolvedor e desenvolvedor, projetos novos vs. existentes, identidade de marca integrada, craft visual e backlog de 3 tipos.
version: v1.0
locale: pt-br
docSlug: audience-and-experience
chapter: 2
order: 2
---

> **Onde estamos na história**: Com a Amora instalada e suas preferências salvas, este capítulo mostra como ela adapta a comunicação ao seu perfil, trata projetos novos e existentes com segurança, aplica identidade de marca e craft visual, e organiza demandas no backlog leve de 3 tipos.

## 1. Dois Perfis de Comunicação, Uma Mesma Régua de Engenharia

A Amora mantém **dois perfis claros** salvos em `~/.amora/settings.json`:

| Aspecto | `non_developer` | `developer` |
| :--- | :--- | :--- |
| **Público** | Criadores de produto, fundadores, designers, analistas e iniciantes | Engenheiros de software, tech leads, arquitetos e times full-stack |
| **Vocabulário no chat** | Consequências humanas e comportamento do produto, sem jargões de Git ou terminal | Racional técnico direto, raio de impacto, contratos, versões e detalhes de Git |
| **Aprovação de referências** | Resumo simples explicando o que os guias oficiais garantem | Tabela estruturada (`Categoria · Área · Fonte oficial · Status`) |
| **Finalização no Git** | Explica o salvamento seguro da versão (e backup em nuvem opcional) sem comandos crus | Branch, commit, rebase e estado do remoto explícitos |
| **Qualidade por baixo** | **100% idêntica** — LTS/STS, zero warnings, scanners de segurança, testes e isolamento | **100% idêntica** — LTS/STS, zero warnings, scanners de segurança, testes e isolamento |

### Mesma Decisão de Engenharia, Duas Vozes

- **Não desenvolvedor**: *"Quem pode convidar novas pessoas para este aplicativo? Se qualquer membro puder enviar convites, pessoas externas podem entrar sem revisão de um administrador. Recomendo restringir a administradores e criar uma verificação automática para essa regra."*
- **Desenvolvedor**: *"Aplicando RBAC somente-admin em `POST /invitations`, registrando o contrato de autorização na ADR de domínio e adicionando testes unitários + integração `403` negativo no tier `affected` com zero warnings."*

## 2. Projeto Novo (`new`) vs. Projeto Existente (`onboard`)

O `/amora-project` inicia sempre com inspeção determinística do diretório via `amora-core project inspect`:

- **Novo projeto (`new`)**: Alinha ideia, superfícies e escala, oferece criação ou reaproveitamento opcional de identidade de marca antes do scaffold, aprova stack LTS/STS mais recente e gera um **scaffold puro** (sem features não pedidas) com `0` warnings (`strict_zero`), testes passando, segurança validada e `git init` automático se necessário.
- **Adaptar existente (`onboard`)**: Leitura **100% somente leitura e sem julgamentos** — nunca altera nem critica o código existente, preserva versões legadas até você rodar `/amora-update`, aplica a política `no_new_warnings` para não exigir limpeza legada durante features e gera a memória viva do projeto.

## 3. Craft Visual, Acessibilidade e Movimento Fluido

Em projetos com interface gráfica (`web`, `mobile-native`, `desktop`), a Amora ativa automaticamente:

- **Craft Visual Anti-AI-Slop**: Rejeita gradientes clichês e cards sem hierarquia em favor de tokens coesos, tipografia editorial e alinhamento de marca.
- **Acessibilidade WCAG 2.2 AA**: Contraste (`>= 4,5:1` texto, `>= 3:1` controles), marcos semânticos, navegação completa por teclado e `:focus-visible` nítido.
- **Movimento Fluido em GPU**: Anima apenas propriedades de composição (`transform`, `opacity`) e respeita sempre `prefers-reduced-motion: reduce`.

## 4. Backlog Leve de 3 Tipos (`/amora-backlog`)

Itens planejados ficam versionados em Markdown `en-US` dentro de `<repo>/.amora/backlog/` em exatamente **3 categorias**:

| Tipo | Pasta | Criticidade | Finalidade |
| :--- | :--- | :--- | :--- |
| **`feature`** | `.amora/backlog/features/<id>-<slug>.md` | Nenhuma | Novas capacidades de produto e requisitos de negócio |
| **`task`** | `.amora/backlog/tasks/<id>-<slug>.md` | Nenhuma | Melhorias técnicas, refatoração, performance, CI ou arquitetura |
| **`fix`** | `.amora/backlog/fixes/<id>-<slug>.md` | **`high` · `medium` · `low`** | Bugs confirmados e vulnerabilidades de segurança |

Cada item recebe um ID curto de 4 caracteres não sequencial para evitar conflitos em branches paralelas. O `/amora-backlog` é a **única ponte autorizada** para disparar a execução (**Executar**) a partir de um item salvo, que é removido automaticamente ao concluir a entrega.
