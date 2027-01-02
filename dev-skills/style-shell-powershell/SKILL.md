---
name: style-shell-powershell
description: >-
  Enforces safe, portable, readable POSIX sh and PowerShell 5.1+/7+ installer
  scripting with ShellCheck and PSScriptAnalyzer static quality standards.
---

# Style Shell & PowerShell

Scripting style, portability, and static quality skill for Amora's cross-platform terminal installers (`install.sh` on macOS/Linux and `install.ps1` on Windows).

## Prerequisites

- **Runtimes**: None
- **System CLIs**: `sh`, `shellcheck`, `pwsh`
- **Accounts / Integrations**: None

## Selective Module Loading

Read **only** the module(s) required for the current scripting task. Do not load every file in `references/` at once.

| Task Intent | Load Module |
| :--- | :--- |
| Writing portable POSIX `sh` syntax (quoting, parameter expansion, exit status, pipelines) | [posix-sh-portability](references/posix-sh-portability.md) |
| Shell readability, defensive structure, stderr diagnostics, and ShellCheck hygiene | [shell-readability-and-safety](references/shell-readability-and-safety.md) |
| Writing safe, idiomatic PowerShell 5.1+/7+ installer scripts | [powershell-safety-and-idioms](references/powershell-safety-and-idioms.md) |
| Applying PSScriptAnalyzer static analysis rules and compatibility checks | [powershell-static-analysis](references/powershell-static-analysis.md) |

## Execution Boundary

Never read or load files under `upstream/` during normal skill execution. The `upstream/` directory exists solely as an offline archival snapshot for `skill-architect` update diffs.
