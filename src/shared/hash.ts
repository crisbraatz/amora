import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export function sha256String(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function sha256Buffer(input: Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

export async function sha256File(filePath: string): Promise<string> {
  const content = await fs.readFile(filePath);
  return sha256Buffer(content);
}

async function collectRelativeFiles(rootDir: string, currentDir: string, out: string[]): Promise<void> {
  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    if (entry.name === ".DS_Store" || entry.name === "__pycache__") {
      continue;
    }
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Symbolic link encountered while hashing directory: '${fullPath}'.`);
    }
    if (entry.isDirectory()) {
      await collectRelativeFiles(rootDir, fullPath, out);
    } else if (entry.isFile()) {
      out.push(path.relative(rootDir, fullPath).split(path.sep).join("/"));
    }
  }
}

export async function sha256Directory(dirPath: string): Promise<string> {
  const resolved = path.resolve(dirPath);
  const relFiles: string[] = [];
  await collectRelativeFiles(resolved, resolved, relFiles);
  relFiles.sort();

  const digest = createHash("sha256");
  for (const rel of relFiles) {
    const fileHash = await sha256File(path.join(resolved, rel));
    digest.update(`${rel}\0${fileHash}\n`, "utf8");
  }
  return digest.digest("hex");
}
