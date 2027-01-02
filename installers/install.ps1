#Requires -Version 5.1
<#
.SYNOPSIS
  Amora Installer for Windows (PowerShell 5.1+ and PowerShell 7+).
.DESCRIPTION
  Installs Amora globally into %USERPROFILE%\.amora (or $env:AMORA_HOME), verifies
  mandatory runtime dependencies (git >= 2.25.0, Node.js Active LTS >= 26, Python 3 >= 3.9 with
  sqlite3 FTS5, uv, and pinned NVIDIA SkillSpector v2.14.0), validates SHA-256 of
  the release archive, writes CLI shims, configures User PATH, and links detected AI assistants.
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$RequiredNodeMajor = 26
$RequiredSkillspectorVersion = '2.14.0'

function Write-Info {
  [CmdletBinding()]
  param([Parameter(Mandatory = $true)][string]$Message)
  Write-Output $Message
}

function Test-WindowsStoreStub {
  [CmdletBinding()]
  param([Parameter(Mandatory = $true)][string]$ExecutablePath)
  $normalized = $ExecutablePath.Replace('\', '/').ToLowerInvariant()
  return $normalized.Contains('/microsoft/windowsapps/')
}

function Invoke-WebDownload {
  [CmdletBinding()]
  param(
    [Parameter(Mandatory = $true)][string]$Uri,
    [Parameter(Mandatory = $true)][string]$OutFile
  )
  if ($PSVersionTable.PSVersion.Major -lt 6) {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $Uri -OutFile $OutFile -UseBasicParsing
  } else {
    Invoke-WebRequest -Uri $Uri -OutFile $OutFile
  }
}

function Test-Prerequisites {
  [CmdletBinding()]
  param()

  Write-Info "Checking prerequisites..."

  if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw "Required tool 'git' was not found on PATH. Install Git for Windows (>= 2.25.0) and re-run."
  }
  $gitOut = (& git --version 2>&1 | Out-String).Trim()
  if ($gitOut -match '(\d+)\.(\d+)(?:\.(\d+))?(-(?:rc|alpha|beta|dev|pre)[A-Za-z0-9.-]*)?') {
    if ($Matches[4]) {
      throw "Pre-release Git '$gitOut' is blocked by Amora's LTS/STS-only policy."
    }
    $gitMaj = [int]$Matches[1]
    $gitMin = [int]$Matches[2]
    if ($gitMaj -lt 2 -or ($gitMaj -eq 2 -and $gitMin -lt 25)) {
      throw "Git >= 2.25.0 (stable) is required (found '$gitOut'). Amora does not silently upgrade shared OS runtimes; please upgrade Git and re-run."
    }
  } else {
    throw "Unable to determine Git version from '$gitOut'."
  }

  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js Active LTS (>= v$RequiredNodeMajor.0.0) is required. Install it and re-run."
  }
  $nodeVer = (& node -p "process.versions.node").Trim()
  if ($LASTEXITCODE -ne 0) {
    throw "Failed to query Node.js version."
  }
  if ($nodeVer -match '-') {
    throw "Pre-release Node.js v$nodeVer is blocked by Amora's LTS/STS-only policy."
  }
  $nodeMajor = [int]($nodeVer.Split('.')[0])
  if ($nodeMajor -lt $RequiredNodeMajor) {
    throw "Node.js v$nodeVer is below required Active LTS v$RequiredNodeMajor.0.0. Amora does not silently upgrade shared OS runtimes; please upgrade Node.js and re-run."
  }

  $pythonOk = $false
  $probeCode = "import sqlite3, sys; assert sys.version_info >= (3, 9) and sys.version_info.releaselevel == 'final'; c = sqlite3.connect(':memory:'); c.execute('CREATE VIRTUAL TABLE t USING fts5(x)'); c.close(); print(sys.executable)"
  $candidates = @(
    @{ Cmd = 'py'; Prefix = @('-3') },
    @{ Cmd = 'python'; Prefix = @() },
    @{ Cmd = 'python3'; Prefix = @() }
  )
  foreach ($cand in $candidates) {
    if (-not (Get-Command $cand.Cmd -ErrorAction SilentlyContinue)) {
      continue
    }
    try {
      $argsList = @($cand.Prefix) + @('-c', $probeCode)
      $pyExe = (& $cand.Cmd @argsList 2>$null | Select-Object -Last 1)
      if ($LASTEXITCODE -eq 0 -and $pyExe -and (-not (Test-WindowsStoreStub -ExecutablePath $pyExe.Trim()))) {
        $pythonOk = $true
        break
      }
    } catch {
      continue
    }
  }
  if (-not $pythonOk) {
    throw "Python 3 (>= 3.9 stable with sqlite3 FTS5, excluding WindowsApps stub) was not found. Amora does not silently upgrade shared OS runtimes; please install Python 3 and re-run."
  }

  $localBin = Join-Path (Join-Path $HOME '.local') 'bin'
  if ((Test-Path $localBin) -and (-not ($env:PATH.Split(';') -contains $localBin))) {
    $env:PATH = "$localBin;$env:PATH"
  }

  if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
    Write-Info "Installing uv (required for pinned NVIDIA SkillSpector v$RequiredSkillspectorVersion)..."
    try {
      if ($PSVersionTable.PSVersion.Major -lt 6) {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
      }
      Invoke-RestMethod -Uri 'https://astral.sh/uv/install.ps1' | Invoke-Expression
    } catch {
      throw "'uv' could not be installed automatically. Install uv (https://docs.astral.sh/uv/) and re-run."
    }
    if ((Test-Path $localBin) -and (-not ($env:PATH.Split(';') -contains $localBin))) {
      $env:PATH = "$localBin;$env:PATH"
    }
    if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
      throw "'uv' was not found on PATH after installation. Install uv (https://docs.astral.sh/uv/) and re-run."
    }
  }

  $spOk = $false
  if (Get-Command skillspector -ErrorAction SilentlyContinue) {
    $spVer = (& skillspector --version 2>&1 | Out-String)
    if ($LASTEXITCODE -eq 0 -and $spVer -like "*$RequiredSkillspectorVersion*") {
      $spOk = $true
    }
  }
  if (-not $spOk) {
    Write-Info "Installing pinned NVIDIA SkillSpector v$RequiredSkillspectorVersion via uv..."
    & uv tool install --force --python 3.13 "skillspector==$RequiredSkillspectorVersion"
    if ($LASTEXITCODE -ne 0) {
      throw "Failed to install pinned NVIDIA SkillSpector v$RequiredSkillspectorVersion via uv."
    }
  }
}

function Write-AmoraShims {
  [CmdletBinding()]
  param([Parameter(Mandatory = $true)][string]$AmoraHome)

  $binDir = Join-Path $AmoraHome 'bin'
  New-Item -ItemType Directory -Force -Path $binDir | Out-Null

  $amoraCmd = "@echo off`r`nsetlocal`r`nif not defined AMORA_HOME set `"AMORA_HOME=$AmoraHome`"`r`nnode `"%AMORA_HOME%\runtime\dist\src\cli\index.js`" %*`r`n"
  $coreCmd = "@echo off`r`nsetlocal`r`nif not defined AMORA_HOME set `"AMORA_HOME=$AmoraHome`"`r`nnode `"%AMORA_HOME%\runtime\dist\src\core\index.js`" %*`r`n"

  Set-Content -Path (Join-Path $binDir 'amora.cmd') -Value $amoraCmd -Encoding Ascii -NoNewline
  Set-Content -Path (Join-Path $binDir 'amora-core.cmd') -Value $coreCmd -Encoding Ascii -NoNewline
}

function Update-UserPath {
  [CmdletBinding()]
  param([Parameter(Mandatory = $true)][string]$BinDir)

  if ($env:AMORA_NO_MODIFY_PATH -eq '1') {
    return
  }
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (-not $userPath) {
    $userPath = ''
  }
  $parts = $userPath.Split(';') | Where-Object { $_ -ne '' }
  if (-not ($parts -contains $BinDir)) {
    $newPath = if ($parts.Count -gt 0) { ($parts + $BinDir) -join ';' } else { $BinDir }
    [Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
  }
}

function Install-Amora {
  [CmdletBinding()]
  param()

  $amoraHome = if ($env:AMORA_HOME) { $env:AMORA_HOME } else { Join-Path $HOME '.amora' }
  $baseUrl = if ($env:AMORA_RELEASE_BASE_URL) { $env:AMORA_RELEASE_BASE_URL.TrimEnd('/') } else { 'https://github.com/crisbraatz/amora/releases/latest/download' }

  Test-Prerequisites

  $tmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("amora-install-" + [System.Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Force -Path $tmpDir | Out-Null

  try {
    $manifestPath = Join-Path $tmpDir 'release-manifest.json'
    Invoke-WebDownload -Uri "$baseUrl/release-manifest.json" -OutFile $manifestPath

    $manifest = Get-Content -Path $manifestPath -Raw | ConvertFrom-Json
    $version = [string]$manifest.version
    if ($version -notmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$') {
      throw "Blocked non-stable release version '$version'."
    }
    $artifact = $manifest.artifacts.windows
    if (-not $artifact -or -not $artifact.url -or -not $artifact.sha256) {
      throw "Release manifest is missing Windows artifact metadata."
    }

    $zipPath = Join-Path $tmpDir "amora-v$version-windows.zip"
    Write-Info "Downloading Amora v$version..."
    Invoke-WebDownload -Uri ([string]$artifact.url) -OutFile $zipPath

    $actualSha = (Get-FileHash -Path $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $expectedSha = ([string]$artifact.sha256).ToLowerInvariant()
    if ($actualSha -ne $expectedSha) {
      throw "SHA-256 verification failed! Expected $expectedSha, got $actualSha."
    }
    Write-Info "SHA-256 verified."

    $stageDir = Join-Path $tmpDir 'extracted'
    Expand-Archive -Path $zipPath -DestinationPath $stageDir -Force

    New-Item -ItemType Directory -Force -Path $amoraHome | Out-Null
    foreach ($sub in @('runtime', 'engine', 'commands')) {
      $destSub = Join-Path $amoraHome $sub
      if (Test-Path $destSub) {
        Remove-Item -Path $destSub -Recurse -Force
      }
      Copy-Item -Path (Join-Path $stageDir $sub) -Destination $destSub -Recurse -Force
    }

    $skillsDir = Join-Path $amoraHome 'skills'
    New-Item -ItemType Directory -Force -Path $skillsDir | Out-Null
    $destL1 = Join-Path $skillsDir 'level-1'
    if (Test-Path $destL1) {
      Remove-Item -Path $destL1 -Recurse -Force
    }
    Copy-Item -Path (Join-Path (Join-Path $stageDir 'skills') 'level-1') -Destination $destL1 -Recurse -Force
    Copy-Item -Path (Join-Path $stageDir 'LICENSE') -Destination (Join-Path $amoraHome 'LICENSE') -Force

    Write-AmoraShims -AmoraHome $amoraHome

    $manifestOut = @{
      schema_version  = '1.0'
      version         = $version
      installed_at    = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
      artifact_sha256 = $actualSha
    } | ConvertTo-Json -Depth 4
    [System.IO.File]::WriteAllText((Join-Path $amoraHome 'manifest.json'), "$manifestOut`n", (New-Object System.Text.UTF8Encoding($false)))

    Update-UserPath -BinDir (Join-Path $amoraHome 'bin')

    $connectedAis = 'run amora to verify'
    try {
      $reconcileRaw = (& (Join-Path (Join-Path $amoraHome 'bin') 'amora-core.cmd') adapters reconcile --amora-home $amoraHome --home $HOME 2>$null | Out-String)
      if ($LASTEXITCODE -eq 0 -and $reconcileRaw) {
        $parsed = $reconcileRaw | ConvertFrom-Json
        $allAis = @()
        if ($parsed.data.added) { $allAis += $parsed.data.added }
        if ($parsed.data.repaired) { $allAis += $parsed.data.repaired }
        if ($parsed.data.healthy) { $allAis += $parsed.data.healthy }
        $connectedAis = if ($allAis.Count -gt 0) { $allAis -join ', ' } else { 'none detected yet' }
      }
    } catch {
      $connectedAis = 'run amora to verify'
    }

    Write-Info ""
    Write-Info "Amora v$version installed to $amoraHome"
    Write-Info "  AI assistants: $connectedAis"
    Write-Info ""
    Write-Info "Open a new terminal and run 'amora'."
  } finally {
    if (Test-Path $tmpDir) {
      Remove-Item -Path $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
}

Install-Amora
