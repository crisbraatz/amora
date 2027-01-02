# Cross-Platform Line Endings (`.gitattributes`)

Actionable guidance synthesized from the official Git `gitattributes` manual.

## Core Rules

1. **Commit an Explicit `.gitattributes` in Every Cross-Platform Repo**: Never leave line-ending behavior to each developer's local `core.autocrlf` setting.
2. **Enforce `LF` on Shell Scripts and Standard Source Files**:
   ```gitattributes
   * text=auto eol=lf
   *.sh text eol=lf
   *.ps1 text eol=crlf
   *.cmd text eol=crlf
   *.bat text eol=crlf
   *.png binary
   *.ico binary
   *.svg text eol=lf
   ```
   Unix `/bin/sh` fails on `CRLF` shebangs (`#!/bin/sh\r`), while Windows `.cmd`/`.bat` and legacy PowerShell tooling expect consistent explicit line endings.
3. **Mark Binary Assets Explicitly**: Prevent Git from corrupting images, fonts, archives, or icons during text normalization by declaring `binary` in `.gitattributes`.
