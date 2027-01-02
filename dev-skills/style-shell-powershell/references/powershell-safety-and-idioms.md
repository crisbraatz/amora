# PowerShell Safety and Idioms (5.1+ and 7+)

Actionable guidance synthesized from Microsoft's Strongly Encouraged PowerShell Development Guidelines.

## Core Rules

1. **Enforce Strict Mode and Fail-Fast Semantics**: Begin every installer or automation script with:
   ```powershell
   Set-StrictMode -Version Latest
   $ErrorActionPreference = 'Stop'
   ```
   Verify `$LASTEXITCODE` explicitly after invoking native executables (`git`, `node`, `python`, `uv`).
2. **Maintain Compatibility Across Windows PowerShell 5.1 and PowerShell 7+**:
   - Explicitly enable TLS 1.2+ on Windows PowerShell 5.1 before web requests (`[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`).
   - Avoid PowerShell 7-only operators (`??`, `&&`, ternary `?:`) in `install.ps1` so default Windows 10/11 machines running PowerShell 5.1 succeed out of the box.
   - Use `-UseBasicParsing` only when running on Windows PowerShell 5.1 (`$PSVersionTable.PSVersion.Major -lt 6`).
3. **Use Approved Verbs and `[CmdletBinding()]`**: Name helper functions with standard PowerShell `Verb-Noun` pairs (`Get-`, `Install-`, `Test-`, `Resolve-`, `Update-`) and declare typed `param(...)` blocks.
4. **Verify Checksums with `Get-FileHash`**: Validate downloaded release archives using `(Get-FileHash -Path $archive -Algorithm SHA256).Hash` compared case-insensitively against the signed/published `checksums.sha256` before extracting.
5. **Handle Paths Safely with `Join-Path`**: Never concatenate Windows paths manually with string interpolation; use `Join-Path` and quote paths containing spaces (such as `%USERPROFILE%`).
6. **Filter the Microsoft Store Python Stub**: When detecting Python on Windows, check `py -3`, `python`, and `python3` while explicitly skipping `%LOCALAPPDATA%\Microsoft\WindowsApps\python*.exe` aliases that launch the Store instead of a real interpreter.
7. **Clean Up with `try / finally`**: Always remove temporary staging directories inside a `finally` block so failed installs leave no debris behind.
