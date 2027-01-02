#!/usr/bin/env node
/**
 * Deterministic release packager for Amora.
 * Produces:
 *   - amora-v<version>-posix.tar.gz
 *   - amora-v<version>-windows.zip
 *   - checksums.sha256
 *   - release-manifest.json
 *
 * Strictly excludes development-only directories (dev-skills/, tests/, docs/, assets/, .github/, node_modules/).
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..");

const STABLE_SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const IGNORED_NAMES = new Set(["__pycache__", ".DS_Store", ".pytest_cache"]);

function parseArgs(argv) {
  const opts = {
    outDir: path.join(REPO_ROOT, "release-artifacts"),
    baseUrl: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--out-dir" && argv[i + 1]) {
      opts.outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--base-url" && argv[i + 1]) {
      opts.baseUrl = argv[i + 1].replace(/\/+$/, "");
      i += 1;
    }
  }
  return opts;
}

function sha256File(filePath) {
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function copyTreeClean(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (IGNORED_NAMES.has(entry.name) || entry.name.endsWith(".pyc")) {
      continue;
    }
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing to package symlink into release artifact: ${path.join(srcDir, entry.name)}`);
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTreeClean(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function resolvePython() {
  const candidates =
    process.platform === "win32"
      ? [
          { bin: "py", args: ["-3"] },
          { bin: "python", args: [] },
        ]
      : [
          { bin: "python3", args: [] },
          { bin: "python", args: [] },
        ];
  for (const c of candidates) {
    try {
      execFileSync(c.bin, [...c.args, "--version"], { stdio: "ignore", timeout: 5000 });
      return c;
    } catch {
      // Try next candidate
    }
  }
  throw new Error("Python 3 is required to build deterministic Windows .zip release archives.");
}

function buildZipDeterministic(pythonCmd, stagingDir, zipPath) {
  const pyScript = [
    "import os, sys, zipfile",
    "src_root, out_zip = sys.argv[1], sys.argv[2]",
    "files = []",
    "for dirpath, dirnames, filenames in os.walk(src_root):",
    "  dirnames.sort()",
    "  for fn in sorted(filenames):",
    "    full = os.path.join(dirpath, fn)",
    "    rel = os.path.relpath(full, src_root).replace(os.sep, '/')",
    "    files.append((rel, full))",
    "files.sort(key=lambda item: item[0])",
    "with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:",
    "  for rel, full in files:",
    "    info = zipfile.ZipInfo(rel, date_time=(2027, 1, 1, 0, 0, 0))",
    "    info.compress_type = zipfile.ZIP_DEFLATED",
    "    with open(full, 'rb') as fh:",
    "      zf.writestr(info, fh.read())",
  ].join("\n");

  execFileSync(pythonCmd.bin, [...pythonCmd.args, "-c", pyScript, stagingDir, zipPath], {
    stdio: "inherit",
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  });
}

function buildTarGz(stagingDir, tarPath) {
  execFileSync("tar", ["-czf", tarPath, "-C", stagingDir, "."], {
    stdio: "inherit",
    env: { ...process.env, COPYFILE_DISABLE: "1" },
  });
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"));
  const version = String(pkg.version ?? "").trim();
  if (!STABLE_SEMVER_RE.test(version)) {
    throw new Error(
      `Release packager blocks non-stable version '${version}'. Only stable X.Y.Z SemVer releases are allowed.`,
    );
  }

  const distSrc = path.join(REPO_ROOT, "dist", "src");
  if (!fs.existsSync(path.join(distSrc, "cli", "index.js"))) {
    throw new Error("Missing compiled dist/src/cli/index.js. Run `npm run build` first.");
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  const stagingDir = fs.mkdtempSync(path.join(opts.outDir, ".stage-"));

  try {
    // 1. Runtime (compiled TypeScript ESM + minimal package.json)
    copyTreeClean(distSrc, path.join(stagingDir, "runtime", "dist", "src"));
    fs.writeFileSync(
      path.join(stagingDir, "runtime", "package.json"),
      `${JSON.stringify(
        {
          name: "amora",
          version,
          license: "MIT",
          type: "module",
          engines: { node: ">=26.0.0" },
          dependencies: {},
        },
        null,
        2,
      )}\n`,
      "utf8",
    );

    // 2. Embedded private engine (skill-architect, l3-index, protocols)
    copyTreeClean(path.join(REPO_ROOT, "content", "engine"), path.join(stagingDir, "engine"));

    // 3. Curated Level 1 skills (global private)
    copyTreeClean(
      path.join(REPO_ROOT, "content", "skills", "level-1"),
      path.join(stagingDir, "skills", "level-1"),
    );

    // 4. 8 Canonical /amora* commands
    copyTreeClean(path.join(REPO_ROOT, "content", "commands"), path.join(stagingDir, "commands"));

    // 5. License
    fs.copyFileSync(path.join(REPO_ROOT, "LICENSE"), path.join(stagingDir, "LICENSE"));

    // Double-check dev-skills NEVER entered the staging directory
    if (fs.existsSync(path.join(stagingDir, "dev-skills"))) {
      throw new Error("Invariant violation: dev-skills must never be packaged in release artifacts.");
    }

    const posixFile = `amora-v${version}-posix.tar.gz`;
    const windowsFile = `amora-v${version}-windows.zip`;
    const posixPath = path.join(opts.outDir, posixFile);
    const windowsPath = path.join(opts.outDir, windowsFile);

    const pythonCmd = resolvePython();
    buildTarGz(stagingDir, posixPath);
    buildZipDeterministic(pythonCmd, stagingDir, windowsPath);

    const posixSha = sha256File(posixPath);
    const windowsSha = sha256File(windowsPath);
    const baseUrl =
      opts.baseUrl ?? `https://github.com/crisbraatz/amora/releases/download/v${version}`;

    const checksumsText = `${posixSha}  ${posixFile}\n${windowsSha}  ${windowsFile}\n`;
    fs.writeFileSync(path.join(opts.outDir, "checksums.sha256"), checksumsText, "utf8");

    const manifest = {
      schema_version: "1.0",
      version,
      released_at: new Date().toISOString(),
      artifacts: {
        posix: {
          filename: posixFile,
          url: `${baseUrl}/${posixFile}`,
          sha256: posixSha,
          bytes: fs.statSync(posixPath).size,
        },
        windows: {
          filename: windowsFile,
          url: `${baseUrl}/${windowsFile}`,
          sha256: windowsSha,
          bytes: fs.statSync(windowsPath).size,
        },
      },
    };
    fs.writeFileSync(
      path.join(opts.outDir, "release-manifest.json"),
      `${JSON.stringify(manifest, null, 2)}\n`,
      "utf8",
    );

    console.log(`Built release artifacts for Amora v${version} in ${opts.outDir}`);
    console.log(`  ${posixFile} (${posixSha.slice(0, 12)}...)`);
    console.log(`  ${windowsFile} (${windowsSha.slice(0, 12)}...)`);
  } finally {
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
}

main();
