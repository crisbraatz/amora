import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { sha256Directory, sha256File, sha256String } from "../../src/shared/hash.js";

await describe("hash", async () => {
  await it("computes deterministic SHA-256 for strings and files", async (t) => {
    // Official FIPS 180-4 SHA-256 test vector for "abc"
    assert.equal(
      sha256String("abc"),
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "amora-hash-"));
    t.after(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    const fileA = path.join(tmpDir, "a.txt");
    await fs.writeFile(fileA, "abc", "utf8");
    assert.equal(await sha256File(fileA), sha256String("abc"));
  });

  await it("hashes directory trees deterministically and rejects symlinks", async (t) => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "amora-dirhash-"));
    t.after(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    await fs.mkdir(path.join(tmpDir, "sub"), { recursive: true });
    await fs.writeFile(path.join(tmpDir, "a.txt"), "hello", "utf8");
    await fs.writeFile(path.join(tmpDir, "sub", "b.txt"), "world", "utf8");

    const h1 = await sha256Directory(tmpDir);
    const h2 = await sha256Directory(tmpDir);
    assert.equal(h1, h2);
    assert.equal(h1.length, 64);

    await fs.writeFile(path.join(tmpDir, "sub", "b.txt"), "world!", "utf8");
    const h3 = await sha256Directory(tmpDir);
    assert.notEqual(h1, h3);

    await fs.symlink(path.join(tmpDir, "a.txt"), path.join(tmpDir, "link.txt"));
    await assert.rejects(() => sha256Directory(tmpDir), /Symbolic link/);
  });
});
