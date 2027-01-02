import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import {
  assertPathWithinRoot,
  getGlobalPaths,
  getProjectL3IndexPath,
  getProjectPaths,
  getSessionDir,
  getWorktreeDir,
  resolveAmoraHome,
} from "../../src/core/paths.js";

await describe("paths", async () => {
  await it("honors AMORA_HOME override and builds consistent global paths", () => {
    const home = resolveAmoraHome({ AMORA_HOME: "/tmp/custom-amora-home" });
    assert.equal(home, path.resolve("/tmp/custom-amora-home"));

    const globalPaths = getGlobalPaths(home);
    assert.equal(globalPaths.settingsFile, path.join(home, "settings.json"));
    assert.equal(globalPaths.updateCheckFile, path.join(home, "update-check.json"));
    assert.equal(globalPaths.adaptersFile, path.join(home, "adapters.json"));
    assert.equal(globalPaths.toolsDir, path.join(home, "tools"));
    assert.equal(globalPaths.level1SkillsDir, path.join(home, "skills", "level-1"));
    assert.equal(
      getSessionDir(globalPaths, "proj1", "sess1"),
      path.join(home, "sessions", "proj1", "sess1"),
    );
    assert.equal(
      getWorktreeDir(globalPaths, "proj1", "sess1"),
      path.join(home, "worktrees", "proj1", "sess1"),
    );
    assert.equal(
      getProjectL3IndexPath(globalPaths, "proj1"),
      path.join(home, "cache", "proj1", "l3-index.sqlite"),
    );
  });

  await it("builds project paths separating backlog features, tasks, fixes, L2, and L3", () => {
    const proj = getProjectPaths("/tmp/sample-repo");
    assert.equal(proj.amoraDir, path.resolve("/tmp/sample-repo/.amora"));
    assert.equal(proj.backlogFeaturesDir, path.join(proj.amoraDir, "backlog", "features"));
    assert.equal(proj.backlogTasksDir, path.join(proj.amoraDir, "backlog", "tasks"));
    assert.equal(proj.backlogFixesDir, path.join(proj.amoraDir, "backlog", "fixes"));
    assert.equal(proj.level2SkillsDir, path.join(proj.amoraDir, "skills", "level-2"));
    assert.equal(
      proj.level3FeaturesDir,
      path.join(proj.amoraDir, "skills", "level-3", "business-domain", "references", "features"),
    );
  });

  await it("blocks path traversal escaping root directories", () => {
    const root = path.resolve("/tmp/amora-sandbox");
    assert.equal(
      assertPathWithinRoot(root, path.join(root, "sub", "file.md")),
      path.join(root, "sub", "file.md"),
    );
    assert.throws(
      () => assertPathWithinRoot(root, path.join(root, "..", "outside.txt")),
      /Path traversal rejected/,
    );
  });
});
