import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { getGlobalPaths } from "../../src/core/paths.js";
import {
  detectApplicableScanners,
  ensureSecurityScanners,
  parseGitleaksJson,
  parseOpengrepJson,
  parseOsvScannerJson,
  parseTrivyJson,
  parseZizmorJson,
  resolveScannerBinary,
  runSecurityScanners,
  selectReleaseAssetName,
  type ScannerCommandRunner,
} from "../../src/core/security/scanners.js";

await describe("on-demand security scanners (detect, ensure, parse, run)", async () => {
  await it("detects applicable scanners proportionally to repository artifacts", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-sec-detect-"));
    try {
      const globalPaths = getGlobalPaths(path.join(tmp, "amora-home"));
      const emptyEnv = { PATH: "" };

      // 1. Docs-only repo -> ONLY gitleaks applicable
      const docsRepo = path.join(tmp, "docs-only");
      await fs.mkdir(docsRepo, { recursive: true });
      await fs.writeFile(path.join(docsRepo, "README.md"), "# Docs\n", "utf8");
      const docsReport = await detectApplicableScanners(globalPaths, docsRepo, { env: emptyEnv });
      assert.deepEqual(docsReport.applicable_scanners, ["gitleaks"]);
      assert.deepEqual(docsReport.missing_scanners, ["gitleaks"]);

      // 2. App repo (lockfile + source) -> gitleaks, osv-scanner, opengrep
      const appRepo = path.join(tmp, "app-repo");
      await fs.mkdir(path.join(appRepo, "src"), { recursive: true });
      await fs.writeFile(path.join(appRepo, "package-lock.json"), "{}\n", "utf8");
      await fs.writeFile(path.join(appRepo, "src", "index.ts"), "export const x = 1;\n", "utf8");
      const appReport = await detectApplicableScanners(globalPaths, appRepo, { env: emptyEnv });
      assert.deepEqual(appReport.applicable_scanners, ["gitleaks", "osv-scanner", "opengrep"]);

      // 3. Full repo (+ Dockerfile + .github/workflows/ci.yml) -> all 5 applicable
      const fullRepo = path.join(tmp, "full-repo");
      await fs.mkdir(path.join(fullRepo, "src"), { recursive: true });
      await fs.mkdir(path.join(fullRepo, ".github", "workflows"), { recursive: true });
      await fs.writeFile(path.join(fullRepo, "uv.lock"), "# uv\n", "utf8");
      await fs.writeFile(path.join(fullRepo, "src", "main.py"), "print('ok')\n", "utf8");
      await fs.writeFile(path.join(fullRepo, "Dockerfile"), "FROM scratch\n", "utf8");
      await fs.writeFile(path.join(fullRepo, ".github", "workflows", "ci.yml"), "name: CI\n", "utf8");
      const fullReport = await detectApplicableScanners(globalPaths, fullRepo, { env: emptyEnv });
      assert.deepEqual(fullReport.applicable_scanners, [
        "gitleaks",
        "osv-scanner",
        "opengrep",
        "trivy",
        "zizmor",
      ]);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("resolves binaries preferring PATH over ~/.amora/tools and selects release assets per OS/arch", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-sec-res-"));
    try {
      const globalPaths = getGlobalPaths(path.join(tmp, "amora-home"));
      const pathBin = path.join(tmp, "path-bin");
      await fs.mkdir(pathBin, { recursive: true });
      await fs.mkdir(globalPaths.toolsDir, { recursive: true });

      const binFile = process.platform === "win32" ? "gitleaks.exe" : "gitleaks";
      const toolsGl = path.join(globalPaths.toolsDir, binFile);
      await fs.writeFile(toolsGl, "#!/bin/sh\n", "utf8");
      const fromTools = await resolveScannerBinary(globalPaths, "gitleaks", {
        env: { PATH: pathBin },
        platform: process.platform,
      });
      assert.equal(fromTools.source, "amora_tools");
      assert.equal(fromTools.path, toolsGl);

      const pathGl = path.join(pathBin, binFile);
      await fs.writeFile(pathGl, "#!/bin/sh\n", "utf8");
      const fromPath = await resolveScannerBinary(globalPaths, "gitleaks", {
        env: { PATH: pathBin },
        platform: process.platform,
      });
      assert.equal(fromPath.source, "path");
      assert.equal(fromPath.path, pathGl);

      // Asset selection matrix across OS/arch
      assert.equal(
        selectReleaseAssetName(
          "gitleaks",
          ["gitleaks_8.30.1_darwin_arm64.tar.gz", "gitleaks_8.30.1_linux_x64.tar.gz"],
          "darwin",
          "arm64",
        ),
        "gitleaks_8.30.1_darwin_arm64.tar.gz",
      );
      assert.equal(
        selectReleaseAssetName(
          "osv-scanner",
          ["osv-scanner_linux_amd64", "osv-scanner_windows_amd64.exe"],
          "win32",
          "x64",
        ),
        "osv-scanner_windows_amd64.exe",
      );
      assert.equal(
        selectReleaseAssetName(
          "opengrep",
          ["opengrep_osx_arm64", "opengrep_linux_x86"],
          "linux",
          "x64",
        ),
        "opengrep_linux_x86",
      );
      assert.equal(
        selectReleaseAssetName(
          "trivy",
          ["trivy_0.77.0_Linux-64bit.tar.gz", "trivy_0.77.0_macOS-ARM64.tar.gz"],
          "linux",
          "x64",
        ),
        "trivy_0.77.0_Linux-64bit.tar.gz",
      );
      assert.equal(
        selectReleaseAssetName(
          "zizmor",
          ["zizmor-x86_64-unknown-linux-gnu.tar.gz", "zizmor-aarch64-apple-darwin.tar.gz"],
          "darwin",
          "arm64",
        ),
        "zizmor-aarch64-apple-darwin.tar.gz",
      );
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("provisions missing binaries into ~/.amora/tools with SHA-256 verification and rejects checksum tampering", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-sec-ensure-"));
    try {
      const globalPaths = getGlobalPaths(path.join(tmp, "amora-home"));
      const repoDir = path.join(tmp, "repo");
      await fs.mkdir(repoDir, { recursive: true });
      await fs.writeFile(path.join(repoDir, "package-lock.json"), "{}\n", "utf8");

      const fakeBinary = Buffer.from("#!/bin/sh\necho osv\n", "utf8");
      const validSha = createHash("sha256").update(fakeBinary).digest("hex");

      const okFetch: typeof fetch = async (input) => {
        await Promise.resolve();
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.includes("/releases/latest")) {
          return new Response(
            JSON.stringify({
              tag_name: "v2.8.1",
              assets: [
                {
                  name: "osv-scanner_linux_amd64",
                  browser_download_url: "https://example.test/osv-scanner_linux_amd64",
                  digest: `sha256:${validSha}`,
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(new Uint8Array(fakeBinary), { status: 200 });
      };

      const ensured = await ensureSecurityScanners(globalPaths, repoDir, {
        env: { PATH: "" },
        platform: "linux",
        arch: "x64",
        scanners: ["osv-scanner"],
        fetchImpl: okFetch,
      });
      assert.deepEqual(ensured.installed, ["osv-scanner"]);
      assert.equal(ensured.failed.length, 0);
      await fs.access(path.join(globalPaths.toolsDir, "osv-scanner"));

      // Second call reuses installed tool without re-downloading
      const second = await ensureSecurityScanners(globalPaths, repoDir, {
        env: { PATH: "" },
        platform: "linux",
        arch: "x64",
        scanners: ["osv-scanner"],
        fetchImpl: () => {
          throw new Error("Should not fetch already-installed binary");
        },
      });
      assert.deepEqual(second.already_available, ["osv-scanner"]);
      assert.deepEqual(second.installed, []);

      // Tampered SHA-256 must fail cleanly without leaving broken binary
      const badFetch: typeof fetch = async (input) => {
        await Promise.resolve();
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.includes("/releases/latest")) {
          return new Response(
            JSON.stringify({
              tag_name: "v2.3.0",
              assets: [
                {
                  name: "opengrep_linux_x86",
                  browser_download_url: "https://example.test/opengrep_linux_x86",
                  digest: `sha256:${"0".repeat(64)}`,
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(new Uint8Array(fakeBinary), { status: 200 });
      };
      const tampered = await ensureSecurityScanners(globalPaths, repoDir, {
        env: { PATH: "" },
        platform: "linux",
        arch: "x64",
        scanners: ["opengrep"],
        fetchImpl: badFetch,
      });
      assert.equal(tampered.installed.length, 0);
      assert.equal(tampered.failed.length, 1);
      assert.ok(tampered.failed[0]?.error.includes("SHA-256 verification failed"));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("parses and normalizes all 5 scanner JSON outputs with secret redaction and executes diff/full runs", async () => {
    const fakeSecret = ["ghp", "1234567890abcdefghij1234567890123456"].join("_");
    const gl = parseGitleaksJson(
      JSON.stringify([
        {
          RuleID: "github-pat",
          File: "src/config.ts",
          StartLine: 14,
          Description: `Exposed token ${fakeSecret}`,
        },
      ]),
    );
    assert.equal(gl.length, 1);
    const gl0 = gl[0];
    assert.ok(gl0 !== undefined);
    assert.equal(gl0.severity, "high");
    assert.equal(gl0.kind, "fix");
    assert.ok(!gl0.message.includes(fakeSecret));

    const osv = parseOsvScannerJson(
      JSON.stringify({
        results: [
          {
            source: { path: "package-lock.json" },
            packages: [
              {
                package: { name: "lodash", version: "4.17.15" },
                groups: [{ ids: ["GHSA-1234"], max_severity: "7.5" }],
                vulnerabilities: [{ id: "GHSA-1234", summary: "Prototype pollution" }],
              },
            ],
          },
        ],
      }),
    );
    assert.equal(osv.length, 1);
    const osv0 = osv[0];
    assert.ok(osv0 !== undefined);
    assert.equal(osv0.severity, "high");
    assert.equal(osv0.rule_id, "GHSA-1234");

    const og = parseOpengrepJson(
      JSON.stringify({
        results: [
          {
            check_id: "ts.security.eval-injection",
            path: "src/run.ts",
            start: { line: 42 },
            extra: { severity: "WARNING", message: "Avoid dynamic eval" },
          },
        ],
      }),
    );
    assert.equal(og.length, 1);
    const og0 = og[0];
    assert.ok(og0 !== undefined);
    assert.equal(og0.severity, "medium");
    assert.equal(og0.line, 42);

    const trivy = parseTrivyJson(
      JSON.stringify({
        Results: [
          {
            Target: "Dockerfile",
            Misconfigurations: [
              {
                ID: "DS002",
                Title: "Image user should not be root",
                Severity: "HIGH",
                CauseMetadata: { StartLine: 5 },
              },
            ],
          },
        ],
      }),
    );
    assert.equal(trivy.length, 1);
    const trivy0 = trivy[0];
    assert.ok(trivy0 !== undefined);
    assert.equal(trivy0.severity, "high");
    assert.equal(trivy0.line, 5);

    const ziz = parseZizmorJson(
      JSON.stringify([
        {
          ident: "template-injection",
          desc: "code injection via template expansion",
          determinations: { severity: "High" },
          locations: [
            {
              symbolic: {
                key: { Local: { verbatim_path: ".github/workflows/ci.yml" } },
                annotation: "this step",
              },
              concrete: { location: { start_point: { row: 56 } } },
            },
          ],
        },
      ]),
    );
    assert.equal(ziz.length, 1);
    const ziz0 = ziz[0];
    assert.ok(ziz0 !== undefined);
    assert.equal(ziz0.severity, "high");
    assert.equal(ziz0.line, 57);

    // Run end-to-end orchestration with mocked runner in full mode
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-sec-run-"));
    try {
      const globalPaths = getGlobalPaths(path.join(tmp, "amora-home"));
      const repoDir = path.join(tmp, "repo");
      await fs.mkdir(path.join(repoDir, "src"), { recursive: true });
      await fs.mkdir(path.join(repoDir, ".github", "workflows"), { recursive: true });
      await fs.mkdir(globalPaths.toolsDir, { recursive: true });
      await fs.writeFile(path.join(repoDir, "package-lock.json"), "{}\n", "utf8");
      await fs.writeFile(path.join(repoDir, "src", "app.ts"), "export const ok = true;\n", "utf8");
      await fs.writeFile(path.join(repoDir, ".github", "workflows", "ci.yml"), "name: CI\n", "utf8");

      // Only osv-scanner and zizmor exist in toolsDir; gitleaks/opengrep missing -> cleanly skipped
      await fs.writeFile(path.join(globalPaths.toolsDir, "osv-scanner"), "#!/bin/sh\n", "utf8");
      await fs.writeFile(path.join(globalPaths.toolsDir, "zizmor"), "#!/bin/sh\n", "utf8");

      const mockRunner: ScannerCommandRunner = async (cmd) => {
        await Promise.resolve();
        if (cmd.endsWith("osv-scanner")) {
          return {
            stdout: JSON.stringify({
              results: [
                {
                  source: { path: "package-lock.json" },
                  packages: [
                    {
                      package: { name: "demo", version: "1.0.0" },
                      vulnerabilities: [
                        { id: "OSV-LOW", summary: "Low issue", database_specific: { severity: "LOW" } },
                      ],
                    },
                  ],
                },
              ],
            }),
            stderr: "",
            exitCode: 1,
          };
        }
        if (cmd.endsWith("zizmor")) {
          return {
            stdout: JSON.stringify([
              {
                ident: "template-injection",
                desc: "template injection",
                determinations: { severity: "High" },
              },
            ]),
            stderr: "",
            exitCode: 1,
          };
        }
        return { stdout: "", stderr: "", exitCode: 0 };
      };

      const runReport = await runSecurityScanners(globalPaths, repoDir, {
        env: { PATH: "" },
        platform: "darwin",
        mode: "full",
        runner: mockRunner,
      });
      assert.deepEqual(runReport.executed, ["osv-scanner", "zizmor"]);
      assert.equal(runReport.skipped.length, 2);
      assert.equal(runReport.counts.total, 2);
      assert.equal(runReport.counts.high, 1);
      assert.equal(runReport.counts.low, 1);
      // Sorted high -> low
      assert.equal(runReport.findings[0]?.severity, "high");
      assert.equal(runReport.findings[1]?.severity, "low");
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
