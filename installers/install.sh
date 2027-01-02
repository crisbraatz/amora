#!/bin/sh
# Amora Installer for macOS and Linux (strict POSIX sh)
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.sh | sh
#
# Environment overrides:
#   AMORA_HOME              Target installation directory (default: "$HOME/.amora")
#   AMORA_RELEASE_BASE_URL  Release download base URL (default: GitHub latest release)
#   AMORA_NO_MODIFY_PATH    Set to 1 to skip modifying shell profile files

set -eu

AMORA_HOME="${AMORA_HOME:-$HOME/.amora}"
AMORA_RELEASE_BASE_URL="${AMORA_RELEASE_BASE_URL:-https://github.com/crisbraatz/amora/releases/latest/download}"
REQUIRED_NODE_MAJOR=26
REQUIRED_SKILLSPECTOR_VERSION="2.14.0"

TMP_DIR=""
UPDATED_PROFILES=""

log() {
  printf '%s\n' "$1"
}

err() {
  printf 'ERROR: %s\n' "$1" >&2
}

cleanup() {
  if [ -n "$TMP_DIR" ] && [ -d "$TMP_DIR" ]; then
    rm -rf "$TMP_DIR"
  fi
}

trap cleanup EXIT INT TERM

need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    err "Required tool '$1' was not found on PATH."
    return 1
  fi
  return 0
}

download_file() {
  url="$1"
  dest="$2"
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$url" -o "$dest"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$dest" "$url"
  else
    err "Neither 'curl' nor 'wget' is available to download release artifacts."
    return 1
  fi
}

compute_sha256() {
  file="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$file" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$file" | awk '{print $1}'
  else
    err "Neither 'sha256sum' nor 'shasum' is available for SHA-256 verification."
    return 1
  fi
}

check_prerequisites() {
  log "Checking prerequisites..."

  need_cmd tar
  need_cmd git

  git_out="$(git --version 2>&1 || true)"
  git_ver="$(printf '%s' "$git_out" | awk '{for(i=1;i<=NF;i++) if($i ~ /^[0-9]+\.[0-9]+/) {print $i; exit}}')"
  case "$git_ver" in
    *-rc*|*-alpha*|*-beta*|*-dev*|*-pre*)
      err "Pre-release Git v${git_ver} is blocked by Amora's LTS/STS-only policy."
      exit 1
      ;;
  esac
  git_major="$(printf '%s' "$git_ver" | awk -F. '{print $1}')"
  git_minor="$(printf '%s' "$git_ver" | awk -F. '{print $2}')"
  if [ -z "$git_major" ] || [ "$git_major" -lt 2 ] || { [ "$git_major" -eq 2 ] && [ "${git_minor:-0}" -lt 25 ]; }; then
    err "Git >= 2.25.0 (stable) is required (found '${git_out}'). Amora does not silently upgrade shared OS runtimes; please upgrade Git and re-run."
    exit 1
  fi

  if ! command -v node >/dev/null 2>&1; then
    err "Node.js Active LTS (>= v${REQUIRED_NODE_MAJOR}.0.0) is required. Install it via your package manager and re-run."
    exit 1
  fi

  node_ver="$(node -p "process.versions.node")"
  node_major="$(printf '%s' "$node_ver" | awk -F. '{print $1}')"
  case "$node_ver" in
    *-*)
      err "Pre-release Node.js v${node_ver} is blocked by Amora's LTS/STS-only policy."
      exit 1
      ;;
  esac
  if [ "$node_major" -lt "$REQUIRED_NODE_MAJOR" ]; then
    err "Node.js v${node_ver} is below required Active LTS v${REQUIRED_NODE_MAJOR}.0.0. Amora does not silently upgrade shared OS runtimes; please upgrade Node.js and re-run."
    exit 1
  fi

  py_bin=""
  if command -v python3 >/dev/null 2>&1; then
    py_bin="python3"
  elif command -v python >/dev/null 2>&1; then
    py_bin="python"
  else
    err "Python 3 (>= 3.9 with sqlite3 FTS5) is required. Install Python 3 and re-run."
    exit 1
  fi

  if ! "$py_bin" -c "import sqlite3, sys; assert sys.version_info >= (3, 9) and sys.version_info.releaselevel == 'final'; c = sqlite3.connect(':memory:'); c.execute('CREATE VIRTUAL TABLE t USING fts5(x)'); c.close()" >/dev/null 2>&1; then
    err "Detected '${py_bin}' does not meet Python >= 3.9 stable with sqlite3 FTS5. Amora does not silently upgrade shared OS runtimes; please install a compatible Python 3."
    exit 1
  fi

  PATH="$HOME/.local/bin:$PATH"
  export PATH

  if ! command -v uv >/dev/null 2>&1; then
    log "Installing uv (required for pinned NVIDIA SkillSpector v${REQUIRED_SKILLSPECTOR_VERSION})..."
    if command -v curl >/dev/null 2>&1; then
      curl -LsSf https://astral.sh/uv/install.sh | sh
    elif command -v wget >/dev/null 2>&1; then
      wget -qO- https://astral.sh/uv/install.sh | sh
    fi
    PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
    export PATH
    if ! command -v uv >/dev/null 2>&1; then
      err "'uv' could not be installed automatically. Install uv (https://docs.astral.sh/uv/) and re-run."
      exit 1
    fi
  fi

  sp_ok=0
  if command -v skillspector >/dev/null 2>&1; then
    sp_out="$(skillspector --version 2>&1 || true)"
    case "$sp_out" in
      *"$REQUIRED_SKILLSPECTOR_VERSION"*)
        sp_ok=1
        ;;
    esac
  fi

  if [ "$sp_ok" -ne 1 ]; then
    log "Installing pinned NVIDIA SkillSpector v${REQUIRED_SKILLSPECTOR_VERSION} via uv..."
    uv tool install --force --python 3.13 "skillspector==${REQUIRED_SKILLSPECTOR_VERSION}"
  fi
}

write_launchers() {
  bin_dir="$AMORA_HOME/bin"
  mkdir -p "$bin_dir"

  cat > "$bin_dir/amora" <<EOF
#!/bin/sh
set -eu
exec node "\${AMORA_HOME:-$AMORA_HOME}/runtime/dist/src/cli/index.js" "\$@"
EOF
  chmod 755 "$bin_dir/amora"

  cat > "$bin_dir/amora-core" <<EOF
#!/bin/sh
set -eu
exec node "\${AMORA_HOME:-$AMORA_HOME}/runtime/dist/src/core/index.js" "\$@"
EOF
  chmod 755 "$bin_dir/amora-core"

  if [ -d "$HOME/.local/bin" ] && [ -w "$HOME/.local/bin" ]; then
    ln -sf "$bin_dir/amora" "$HOME/.local/bin/amora"
    ln -sf "$bin_dir/amora-core" "$HOME/.local/bin/amora-core"
  fi
}

append_profile_path() {
  profile_file="$1"
  export_line="$2"
  profile_dir="$(dirname "$profile_file")"
  mkdir -p "$profile_dir"

  if [ -f "$profile_file" ] && grep -Fq "# >>> amora initialize >>>" "$profile_file"; then
    return 0
  fi

  {
    printf '\n# >>> amora initialize >>>\n'
    printf '%s\n' "$export_line"
    printf '# <<< amora initialize <<<\n'
  } >> "$profile_file"

  if [ -z "$UPDATED_PROFILES" ]; then
    UPDATED_PROFILES="$profile_file"
  else
    UPDATED_PROFILES="${UPDATED_PROFILES}, ${profile_file}"
  fi
}

configure_shell_path() {
  if [ "${AMORA_NO_MODIFY_PATH:-0}" = "1" ]; then
    return 0
  fi

  bin_dir="$AMORA_HOME/bin"
  posix_line="export PATH=\"${bin_dir}:\$PATH\""
  shell_name="$(basename "${SHELL:-sh}")"
  os_name="$(uname -s 2>/dev/null || printf 'POSIX')"

  case "$shell_name" in
    zsh)
      append_profile_path "$HOME/.zshrc" "$posix_line"
      append_profile_path "$HOME/.zprofile" "$posix_line"
      ;;
    bash)
      append_profile_path "$HOME/.bashrc" "$posix_line"
      if [ -f "$HOME/.bash_profile" ]; then
        append_profile_path "$HOME/.bash_profile" "$posix_line"
      else
        append_profile_path "$HOME/.profile" "$posix_line"
      fi
      ;;
    fish)
      append_profile_path "$HOME/.config/fish/config.fish" "fish_add_path \"${bin_dir}\""
      ;;
    *)
      if [ "$os_name" = "Darwin" ]; then
        append_profile_path "$HOME/.zshrc" "$posix_line"
        append_profile_path "$HOME/.zprofile" "$posix_line"
      else
        append_profile_path "$HOME/.profile" "$posix_line"
      fi
      ;;
  esac
}

main() {
  check_prerequisites

  TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/amora-install.XXXXXX")"
  base_url="$(printf '%s' "$AMORA_RELEASE_BASE_URL" | sed 's:/*$::')"
  manifest_file="$TMP_DIR/release-manifest.json"

  download_file "${base_url}/release-manifest.json" "$manifest_file"

  eval "$(node -e '
    const fs = require("node:fs");
    const m = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const v = String(m.version || "");
    if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v)) {
      console.error("Blocked non-stable version: " + v);
      process.exit(1);
    }
    const art = m.artifacts && m.artifacts.posix;
    if (!art || !art.url || !art.sha256) {
      console.error("Release manifest missing posix artifact metadata.");
      process.exit(1);
    }
    const esc = (s) => String(s).replace(/\x27/g, "\x27\\\x27\x27");
    console.log("RELEASE_VERSION=\x27" + esc(v) + "\x27");
    console.log("ARTIFACT_URL=\x27" + esc(art.url) + "\x27");
    console.log("ARTIFACT_SHA256=\x27" + esc(String(art.sha256).toLowerCase()) + "\x27");
  ' "$manifest_file")"

  archive_file="$TMP_DIR/amora-v${RELEASE_VERSION}-posix.tar.gz"
  log "Downloading Amora v${RELEASE_VERSION}..."
  download_file "$ARTIFACT_URL" "$archive_file"

  actual_sha="$(compute_sha256 "$archive_file" | tr '[:upper:]' '[:lower:]')"
  if [ "$actual_sha" != "$ARTIFACT_SHA256" ]; then
    err "SHA-256 verification failed! Expected ${ARTIFACT_SHA256}, got ${actual_sha}."
    exit 1
  fi
  log "SHA-256 verified."

  stage_dir="$TMP_DIR/extracted"
  mkdir -p "$stage_dir"
  tar -xzf "$archive_file" -C "$stage_dir"

  mkdir -p "$AMORA_HOME"
  for sub in runtime engine commands; do
    rm -rf "${AMORA_HOME:?}/$sub"
    cp -R "$stage_dir/$sub" "$AMORA_HOME/$sub"
  done
  mkdir -p "$AMORA_HOME/skills"
  rm -rf "${AMORA_HOME:?}/skills/level-1"
  cp -R "$stage_dir/skills/level-1" "$AMORA_HOME/skills/level-1"
  cp "$stage_dir/LICENSE" "$AMORA_HOME/LICENSE"

  write_launchers
  configure_shell_path

  installed_at="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  cat > "$AMORA_HOME/manifest.json" <<EOF
{
  "schema_version": "1.0",
  "version": "${RELEASE_VERSION}",
  "installed_at": "${installed_at}",
  "artifact_sha256": "${actual_sha}"
}
EOF

  adapters_json="$("$AMORA_HOME/bin/amora-core" adapters reconcile --amora-home "$AMORA_HOME" --home "$HOME" 2>/dev/null || printf '{}')"
  connected_ais="$(node -e '
    try {
      const p = JSON.parse(process.argv[1]);
      const d = p.data || {};
      const all = [...(d.added || []), ...(d.repaired || []), ...(d.healthy || [])];
      console.log(all.length ? all.join(", ") : "none detected yet");
    } catch {
      console.log("run amora to verify");
    }
  ' "$adapters_json")"

  log ""
  log "Amora v${RELEASE_VERSION} installed to ${AMORA_HOME}"
  if [ -n "$UPDATED_PROFILES" ]; then
    log "  PATH updated:  ${UPDATED_PROFILES}"
  fi
  log "  AI assistants: ${connected_ais}"
  log ""
  log "Open a new terminal and run 'amora'."
}

main "$@"
