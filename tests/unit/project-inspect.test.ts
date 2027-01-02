import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { execGit } from "../../src/core/git/exec.js";
import { inspectProjectDirectory, isDependencyUpdateStale } from "../../src/core/project-inspect.js";

await describe("deterministic directory inspection (closed greenfield allowlist vs brownfield)", async () => {
  await it("classifies non-existent and empty directories as eligible for new", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-inspect-"));
    try {
      const missingPath = path.join(tmp, "does-not-exist-yet");
      const missing = await inspectProjectDirectory(missingPath);
      assert.equal(missing.exists, false);
      assert.equal(missing.classification, "not_exists");
      assert.equal(missing.recommended_mode, "new");
      assert.equal(missing.has_amora, false);
      assert.equal(missing.has_git, false);

      const emptyDir = path.join(tmp, "empty");
      await fs.mkdir(emptyDir);
      const empty = await inspectProjectDirectory(emptyDir);
      assert.equal(empty.exists, true);
      assert.equal(empty.classification, "greenfield");
      assert.equal(empty.recommended_mode, "new");
      assert.equal(empty.has_brand_assets, false);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("allows only closed neutral allowlist files in greenfield and detects brand assets", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-inspect-allow-"));
    try {
      await execGit(tmp, ["init"]);
      await fs.writeFile(path.join(tmp, "README.md"), "# Idea\n", "utf8");
      await fs.writeFile(path.join(tmp, "LICENSE"), "MIT\n", "utf8");
      await fs.writeFile(path.join(tmp, ".gitignore"), "node_modules/\n", "utf8");
      await fs.mkdir(path.join(tmp, "assets"), { recursive: true });
      await fs.writeFile(path.join(tmp, "assets", "logo.png"), "fake-png", "utf8");
      await fs.writeFile(path.join(tmp, "assets", "font.woff2"), "fake-font", "utf8");

      const report = await inspectProjectDirectory(tmp);
      assert.equal(report.classification, "greenfield");
      assert.equal(report.recommended_mode, "new");
      assert.equal(report.has_git, true);
      assert.equal(report.has_remote, false);
      assert.equal(report.has_brand_assets, true);
      assert.ok(report.preserved_neutral_files.some((f) => f.includes("logo.png")));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("classifies .github/, .vscode/, manifests, or source files deterministically as brownfield", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-inspect-brown-"));
    try {
      // .github/ MUST NOT be treated as empty/greenfield (strict closed allowlist)
      const ghOnly = path.join(tmp, "gh-only");
      await fs.mkdir(path.join(ghOnly, ".github", "workflows"), { recursive: true });
      await fs.writeFile(path.join(ghOnly, "README.md"), "# Repo\n", "utf8");
      const ghReport = await inspectProjectDirectory(ghOnly);
      assert.equal(ghReport.classification, "brownfield");
      assert.equal(ghReport.recommended_mode, "onboard");

      // Source code / package.json -> brownfield
      const codeRepo = path.join(tmp, "code-repo");
      await fs.mkdir(codeRepo, { recursive: true });
      await fs.writeFile(path.join(codeRepo, "package.json"), '{"name":"demo"}\n', "utf8");
      const codeReport = await inspectProjectDirectory(codeRepo);
      assert.equal(codeReport.classification, "brownfield");
      assert.equal(codeReport.recommended_mode, "onboard");
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("detects already_initialized repos, remote providers, and 7-day update staleness", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-inspect-init-"));
    try {
      await execGit(tmp, ["init"]);
      await execGit(tmp, ["remote", "add", "origin", "https://github.com/example/demo.git"]);
      await fs.mkdir(path.join(tmp, ".amora"), { recursive: true });

      const now = new Date("2027-01-20T12:00:00Z");
      const oldDate = "2027-01-10T12:00:00Z"; // 10 days ago
      const freshDate = "2027-01-18T12:00:00Z"; // 2 days ago

      await fs.writeFile(
        path.join(tmp, ".amora", "project.json"),
        JSON.stringify({
          schema_version: "1.0",
          project_id: "proj-1234567890ab",
          name: "Demo App",
          summary: "Tracks customer orders.",
          last_dependency_update_at: oldDate,
          warning_policy: "no_new_warnings",
        }),
        "utf8",
      );

      const staleReport = await inspectProjectDirectory(tmp, now);
      assert.equal(staleReport.classification, "already_initialized");
      assert.equal(staleReport.recommended_mode, "already_initialized");
      assert.equal(staleReport.has_remote, true);
      assert.equal(staleReport.detected_remote_provider, "github");
      assert.equal(staleReport.project_name, "Demo App");
      assert.equal(staleReport.project_summary, "Tracks customer orders.");
      assert.equal(staleReport.update_older_than_7_days, true);
      assert.equal(staleReport.warning_policy, "no_new_warnings");

      assert.equal(isDependencyUpdateStale(null, now), true);
      assert.equal(isDependencyUpdateStale(oldDate, now), true);
      assert.equal(isDependencyUpdateStale(freshDate, now), false);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("never mistakes global ~/.amora or the user home directory for an initialized project", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-inspect-home-"));
    try {
      const fakeHome = path.join(tmp, "fake-home");
      const globalAmora = path.join(fakeHome, ".amora");
      await fs.mkdir(globalAmora, { recursive: true });
      await fs.writeFile(path.join(globalAmora, "manifest.json"), '{"schema_version":"1.0"}\n', "utf8");
      await fs.writeFile(path.join(globalAmora, "settings.json"), '{"schema_version":"1.0"}\n', "utf8");

      const homeReport = await inspectProjectDirectory(fakeHome, {
        homeDir: fakeHome,
        amoraHome: globalAmora,
      });
      assert.equal(homeReport.classification, "home_directory");
      assert.equal(homeReport.recommended_mode, "choose_subdir");
      assert.equal(homeReport.has_amora, false);

      // Even outside homeDir, a directory with an empty .amora/ (no project.json) is NOT already_initialized
      const strayAmoraDir = path.join(tmp, "stray-dir");
      await fs.mkdir(path.join(strayAmoraDir, ".amora"), { recursive: true });
      const strayReport = await inspectProjectDirectory(strayAmoraDir, {
        homeDir: fakeHome,
        amoraHome: globalAmora,
      });
      assert.equal(strayReport.has_amora, false);
      assert.notEqual(strayReport.classification, "already_initialized");
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
