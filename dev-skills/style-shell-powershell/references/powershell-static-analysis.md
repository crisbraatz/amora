# PowerShell Static Analysis (`PSScriptAnalyzer`)

Actionable guidance synthesized from Microsoft's official PSScriptAnalyzer Rules Reference.

## Core Rules

1. **Run `Invoke-ScriptAnalyzer` as a Zero-Warning Gate**: Validate every `.ps1` script with `PSScriptAnalyzer` at severity `Error` and `Warning`, failing CI whenever any finding is reported.
2. **Avoid Unsafe Invocations**: Never use `Invoke-Expression` (`PSAvoidUsingInvokeExpression`), plain-text credential parameters (`PSAvoidUsingPlainTextForPassword`), or hardcoded secrets.
3. **Avoid Positional Aliases & Ambiguity**: Never use short command aliases (`iwr`, `irm`, `ls`, `rm`, `cp`, `%`, `?`) inside committed `.ps1` scripts (`PSAvoidUsingCmdletAliases`). Always spell full cmdlet names (`Invoke-RestMethod`, `Invoke-WebRequest`, `Remove-Item`, `Copy-Item`) and named parameters.
4. **Use Automatic Variables Properly**:
   - Place `$null` on the left side of equality comparisons (`$null -eq $value`) to satisfy `PSPossibleIncorrectComparisonWithNull`.
   - Never assign to read-only automatic variables (`$args`, `$input`, `$Matches`, etc.).
5. **Use Clean Output Streams**: Avoid `Write-Host` for data output (`PSAvoidUsingWriteHost`); use `Write-Output` for pipeline data, `Write-Information` / `Write-Verbose` for diagnostics, and `Write-Error` / `throw` for failures.
6. **Enforce UTF-8 Encoding Discipline**: Always specify `-Encoding UTF8` (or explicit UTF-8 without BOM via `[System.IO.File]::WriteAllText`) on file writes so Windows PowerShell 5.1 does not silently write UTF-16LE files that break Node.js/Python JSON parsers.
7. **Declare Only Justified Suppressions**: Avoid suppressing analyzer rules; if a narrow rule suppression is genuinely required, scope it via `[Diagnostics.CodeAnalysis.SuppressMessageAttribute(...)]` with a mandatory `Justification` string.
