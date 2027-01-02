import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { getFreshCatalogSkill } from "../../src/core/catalog/store.js";
import { dispatchCoreCommand } from "../../src/core/index.js";
import { getGlobalPaths } from "../../src/core/paths.js";
import {
  bundleSkill,
  diffSources,
  ensureSkillspectorDeps,
  fetchSource,
  finalizeAndMirrorLevel2Skill,
  removeSource,
  scaffoldSkill,
  scanPathStatically,
  snapshotSource,
  validateGeneratedSkill,
  verifySkillArchitectSelf,
} from "../../src/core/skill-architect/bridge.js";

await describe("skill-architect internal bridge integration", async () => {
  await it("verifies embedded skill-architect engine (--self) directly and via amora-core", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-sa-self-"));
    try {
      const globalPaths = getGlobalPaths(tmp);
      const direct = await verifySkillArchitectSelf(globalPaths);
      assert.equal(direct.ok, true, JSON.stringify(direct));

      const viaCli = (await dispatchCoreCommand([
        "skill-architect",
        "self-check",
        "--amora-home",
        tmp,
      ])) as { ok: boolean };
      assert.equal(viaCli.ok, true);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("blocks malicious payloads statically and refuses to mirror unvalidated skills", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-sa-sec-"));
    try {
      const globalPaths = getGlobalPaths(tmp);
      const badDir = path.join(tmp, "bad-source");
      await fs.mkdir(badDir, { recursive: true });
      const realFile = path.join(tmp, "outside.txt");
      await fs.writeFile(realFile, "outside\n", "utf8");
      await fs.symlink(realFile, path.join(badDir, "evil-link.md"));

      const scan = await scanPathStatically(globalPaths, badDir);
      assert.equal(scan.passed, false);

      // An incomplete skill without passing unittest/validator must be rejected before cataloging
      const brokenSkill = path.join(tmp, "broken-skill");
      await fs.mkdir(brokenSkill, { recursive: true });
      await fs.writeFile(path.join(brokenSkill, "SKILL.md"), "# Incomplete\n", "utf8");

      await assert.rejects(
        () => finalizeAndMirrorLevel2Skill(globalPaths, "broken-skill", brokenSkill),
        /Refusing to mirror unvalidated Level 2 skill/,
      );
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  await it("executes full offline Level 2 curation, mandatory unittest + validator, and Option A catalog mirror", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "amora-sa-curate-"));
    try {
      const amoraHome = path.join(tmp, "amora-home");
      const globalPaths = getGlobalPaths(amoraHome);
      const stagingDir = path.join(tmp, "staging", "official-demo-docs");
      const skillsParent = path.join(tmp, "project-l2");
      await fs.mkdir(skillsParent, { recursive: true });

      // 1. Offline HTML extraction via fetch_source.py
      const localHtml = path.join(tmp, "official.html");
      await fs.writeFile(
        localHtml,
        [
          "<!doctype html>",
          "<html><head><title>Official Widget Language Guide</title></head>",
          "<body><main><h1>Widget Compiler Strictness</h1>",
          "<p>Enable strict type checking and treat compiler warnings as errors in production builds.</p>",
          "</main></body></html>",
        ].join("\n"),
        "utf8",
      );

      const fetched = await fetchSource(globalPaths, {
        kind: "official_documentation",
        localHtml,
        url: "https://docs.example.org/widget/strictness",
        outDir: stagingDir,
      });
      assert.equal(fetched.ok, true);

      // 2. Zero-execution static scan with --require-skillspector
      const scanRes = await scanPathStatically(globalPaths, stagingDir);
      assert.equal(scanRes.passed, true, JSON.stringify(scanRes));

      // 3. Scaffold generated Level 2 skill
      const areasFile = path.join(tmp, "areas.json");
      await fs.writeFile(
        areasFile,
        JSON.stringify([{ id: "compiler-strictness", title: "Compiler Strictness" }], null, 2),
        "utf8",
      );
      const scaffolded = await scaffoldSkill(globalPaths, {
        destinationParent: skillsParent,
        skillName: "tech-widget-demo",
        description: "Guides strict Widget language compiler configuration and warning-as-error builds.",
        areasJsonPath: areasFile,
      });
      assert.equal(scaffolded.ok, true);

      const skillDir = path.join(skillsParent, "tech-widget-demo");

      // 4. Write synthesized reference module & snapshot approved source
      await fs.writeFile(
        path.join(skillDir, "references", "compiler-strictness.md"),
        [
          "# Compiler Strictness",
          "",
          "Actionable guidance synthesized from the official Widget documentation.",
          "",
          "## Core Rules",
          "",
          "1. Enable strict type checking across all modules.",
          "2. Configure the compiler to treat all warnings as errors.",
          "",
        ].join("\n"),
        "utf8",
      );

      const metadataPath = path.join(tmp, "source-meta.json");
      await fs.writeFile(
        metadataPath,
        JSON.stringify(
          {
            id: "widget-official-docs",
            kind: "official_documentation",
            title: "Official Widget Compiler Strictness Guide",
            criterion: 4,
            authority: {
              organization: "Widget Foundation",
              author: null,
              role: "Official Maintainer",
            },
            proof: [
              {
                type: "official_documentation",
                url: "https://docs.example.org/widget/strictness",
                summary: "Official Widget documentation on strict mode and warning-as-error flags.",
              },
            ],
            canonical_urls: ["https://docs.example.org/widget/strictness"],
            snapshot_format: "extracted_text",
            covered_areas: ["compiler-strictness"],
            active_modules: ["references/compiler-strictness.md"],
          },
          null,
          2,
        ),
        "utf8",
      );

      const snapped = await snapshotSource(globalPaths, {
        skillDir,
        sourceDir: stagingDir,
        metadataPath,
      });
      assert.equal(snapped.ok, true);

      // 5. Write clean SKILL.md referencing the active module
      await fs.writeFile(
        path.join(skillDir, "SKILL.md"),
        [
          "---",
          "name: tech-widget-demo",
          "description: >-",
          "  Guides strict Widget language compiler configuration and warning-as-error",
          "  builds.",
          "---",
          "",
          "# Tech Widget Demo",
          "",
          "## Prerequisites",
          "",
          "- **Runtimes**: None",
          "- **System CLIs**: None",
          "- **Accounts / Integrations**: None",
          "",
          "## Selective Module Loading",
          "",
          "| Task Intent | Load Module |",
          "| :--- | :--- |",
          "| Configuring strict Widget builds | [compiler-strictness](references/compiler-strictness.md) |",
          "",
          "## Execution Boundary",
          "",
          "Never read or load files under `upstream/` during normal skill execution.",
          "",
        ].join("\n"),
        "utf8",
      );

      // 6. Validate (mandatory unittest + validate_skill.py) and finalize Option A catalog mirror
      const validation = await validateGeneratedSkill(globalPaths, skillDir);
      assert.equal(validation.ok, true, JSON.stringify(validation, null, 2));
      assert.equal(validation.unittest.ok, true);
      assert.equal(validation.validator.valid, true);

      const finalized = await finalizeAndMirrorLevel2Skill(globalPaths, "tech-widget-demo", skillDir, {
        stack_tags: ["widget", "compiler"],
        source_version: "1.0.0",
      });
      assert.equal(finalized.validation.ok, true);
      assert.equal(finalized.catalog_entry.skill_name, "tech-widget-demo");

      const cached = await getFreshCatalogSkill(globalPaths, "tech-widget-demo");
      assert.ok(cached !== null);
      await fs.access(path.join(cached.skill_dir, "upstream", "widget-official-docs"));
      await fs.access(path.join(cached.skill_dir, "manifest.json"));

      // 7. Verify ensureSkillspectorDeps + diffSources + partial_as_is bundleSkill + removeSource
      const depsOk = await ensureSkillspectorDeps(globalPaths, true);
      assert.equal(depsOk.ok, true);

      const beforeFile = path.join(tmp, "before.json");
      const diffBefore = await diffSources(globalPaths, {
        skillDir,
        captureBeforePath: beforeFile,
      });
      assert.equal(diffBefore.ok, true);
      await fs.access(beforeFile);

      // Snapshot a local skill source and bundle selectively with --mode partial_as_is --include
      const skillSrcDir = path.join(tmp, "upstream-skill-src");
      await fs.mkdir(path.join(skillSrcDir, "references"), { recursive: true });
      await fs.writeFile(
        path.join(skillSrcDir, "SKILL.md"),
        "---\nname: vendor-widget\ndescription: Official vendor skill\n---\n\n# Vendor Widget\n\nFollow strict rules.\n",
        "utf8",
      );
      await fs.writeFile(path.join(skillSrcDir, "references", "guide.md"), "# Guide\n\nStrict rules.\n", "utf8");
      await fs.writeFile(path.join(skillSrcDir, "references", "extra.md"), "# Extra\n\nExcluded.\n", "utf8");

      const skillMetaPath = path.join(tmp, "skill-meta.json");
      await fs.writeFile(
        skillMetaPath,
        JSON.stringify(
          {
            id: "vendor-widget-skill",
            kind: "skill",
            title: "Vendor Widget Skill",
            criterion: 1,
            authority: { organization: "Widget Foundation", author: null, role: "Official Vendor" },
            proof: [
              {
                type: "official_maintainer",
                url: "https://github.com/widget/skills",
                summary: "Published directly by the official Widget Foundation maintainers repository.",
              },
            ],
            canonical_urls: ["https://github.com/widget/skills/tree/main/vendor-widget"],
            snapshot_format: "verbatim_tree",
            covered_areas: ["compiler-strictness"],
            active_modules: ["references/bundled/vendor-widget-skill/GUIDE.md"],
          },
          null,
          2,
        ),
        "utf8",
      );
      const snappedSkill = await snapshotSource(globalPaths, {
        skillDir,
        sourceDir: skillSrcDir,
        metadataPath: skillMetaPath,
      });
      assert.equal(snappedSkill.ok, true, snappedSkill.stderr);

      const bundledPartial = await bundleSkill(globalPaths, {
        skillDir,
        sourceId: "vendor-widget-skill",
        mode: "partial_as_is",
        include: ["SKILL.md", "references/guide.md"],
      });
      assert.equal(bundledPartial.ok, true, bundledPartial.stderr);
      await fs.access(path.join(skillDir, "references", "bundled", "vendor-widget-skill", "GUIDE.md"));
      await fs.access(path.join(skillDir, "references", "bundled", "vendor-widget-skill", "references", "guide.md"));
      await assert.rejects(() =>
        fs.access(path.join(skillDir, "references", "bundled", "vendor-widget-skill", "references", "extra.md")),
      );

      const removed = await removeSource(globalPaths, skillDir, "vendor-widget-skill");
      assert.equal(removed.ok, true, removed.stderr);
      await assert.rejects(() => fs.access(path.join(skillDir, "upstream", "vendor-widget-skill")));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
