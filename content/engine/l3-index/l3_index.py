#!/usr/bin/env python3
"""Zero-LLM local SQLite3 FTS5 indexer for Amora Level 3 Business Domain Markdown files.

Source of truth always remains the Markdown files committed in `<repo>/.amora/skills/level-3/business-domain/`.
The SQLite database lives strictly under `~/.amora/cache/<project-id>/l3-index.sqlite` and can be
rebuilt deterministically from Markdown at any time.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sqlite3
import sys
import tempfile
from pathlib import Path
from typing import Any


TOKEN_RE = re.compile(r"[A-Za-z0-9_]+")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def extract_title(markdown: str, fallback: str) -> str:
    for line in markdown.splitlines():
        stripped = line.strip()
        if stripped.startswith("# "):
            title = stripped[2:].strip()
            if title:
                return title
    return fallback


def classify_doc(rel_path: str) -> str:
    normalized = rel_path.replace("\\", "/")
    if normalized == "SKILL.md":
        return "overview"
    if normalized.startswith("references/features/"):
        return "feature"
    if normalized.startswith("references/decisions/"):
        return "decision"
    return "reference"


def collect_l3_documents(l3_dir: Path) -> list[dict[str, str]]:
    if not l3_dir.exists() or not l3_dir.is_dir():
        return []

    docs: list[dict[str, str]] = []
    root_resolved = l3_dir.resolve()

    for dirpath, dirnames, filenames in os.walk(root_resolved, followlinks=False):
        dirnames[:] = sorted(
            d for d in dirnames if not (Path(dirpath) / d).is_symlink() and not d.startswith(".")
        )
        for filename in sorted(filenames):
            if not filename.lower().endswith(".md"):
                continue
            full_path = Path(dirpath) / filename
            if full_path.is_symlink():
                continue
            raw_bytes = full_path.read_bytes()
            text = raw_bytes.decode("utf-8", errors="replace")
            rel_path = full_path.relative_to(root_resolved).as_posix()
            docs.append(
                {
                    "rel_path": rel_path,
                    "kind": classify_doc(rel_path),
                    "title": extract_title(text, full_path.stem),
                    "content": text,
                    "sha256": sha256_bytes(raw_bytes),
                }
            )

    docs.sort(key=lambda item: item["rel_path"])
    return docs


def compute_corpus_fingerprint(docs: list[dict[str, str]]) -> str:
    hasher = hashlib.sha256()
    for doc in docs:
        hasher.update(doc["rel_path"].encode("utf-8"))
        hasher.update(b"\0")
        hasher.update(doc["sha256"].encode("utf-8"))
        hasher.update(b"\n")
    return hasher.hexdigest()


def build_fts_query(raw_query: str) -> str:
    tokens = TOKEN_RE.findall(raw_query)
    if not tokens:
        return ""
    deduped: list[str] = []
    seen: set[str] = set()
    for tok in tokens:
        lowered = tok.lower()
        if lowered not in seen:
            seen.add(lowered)
            deduped.append(lowered)
    # Match any token safely via OR while quoting each term so FTS5 operators cannot trigger syntax errors.
    return " OR ".join(f'"{tok}"' for tok in deduped)


def cmd_rebuild(l3_dir: Path, db_path: Path) -> dict[str, Any]:
    docs = collect_l3_documents(l3_dir)
    corpus_sha = compute_corpus_fingerprint(docs)

    db_path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=".l3-index.", suffix=".sqlite.tmp", dir=str(db_path.parent))
    os.close(fd)
    temp_path = Path(temp_name)

    try:
        con = sqlite3.connect(str(temp_path))
        try:
            con.execute("PRAGMA journal_mode = OFF;")
            con.execute("PRAGMA synchronous = OFF;")
            con.execute(
                """
                CREATE TABLE metadata (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )
                """
            )
            con.execute(
                """
                CREATE VIRTUAL TABLE l3_docs USING fts5(
                    rel_path UNINDEXED,
                    kind UNINDEXED,
                    title,
                    content,
                    sha256 UNINDEXED,
                    tokenize = 'porter unicode61'
                )
                """
            )
            con.executemany(
                "INSERT INTO l3_docs (rel_path, kind, title, content, sha256) VALUES (?, ?, ?, ?, ?)",
                [(d["rel_path"], d["kind"], d["title"], d["content"], d["sha256"]) for d in docs],
            )
            con.executemany(
                "INSERT INTO metadata (key, value) VALUES (?, ?)",
                [
                    ("schema_version", "1.0"),
                    ("corpus_sha256", corpus_sha),
                    ("doc_count", str(len(docs))),
                ],
            )
            con.commit()
        finally:
            con.close()

        os.replace(temp_path, db_path)
    except Exception:
        if temp_path.exists():
            temp_path.unlink(missing_ok=True)
        raise

    return {
        "ok": True,
        "db_path": str(db_path),
        "doc_count": len(docs),
        "corpus_sha256": corpus_sha,
    }


def cmd_status(l3_dir: Path, db_path: Path) -> dict[str, Any]:
    docs = collect_l3_documents(l3_dir)
    current_sha = compute_corpus_fingerprint(docs)

    if not db_path.exists():
        return {
            "exists": False,
            "fresh": False,
            "doc_count": len(docs),
            "corpus_sha256": current_sha,
            "indexed_sha256": None,
        }

    indexed_sha: str | None = None
    try:
        con = sqlite3.connect(f"{db_path.resolve().as_uri()}?mode=ro", uri=True)
        try:
            row = con.execute("SELECT value FROM metadata WHERE key = 'corpus_sha256'").fetchone()
            if row:
                indexed_sha = str(row[0])
        finally:
            con.close()
    except sqlite3.Error:
        indexed_sha = None

    return {
        "exists": True,
        "fresh": indexed_sha == current_sha,
        "doc_count": len(docs),
        "corpus_sha256": current_sha,
        "indexed_sha256": indexed_sha,
    }


def cmd_search(db_path: Path, query: str, limit: int) -> dict[str, Any]:
    if not db_path.exists():
        return {"ok": True, "query": query, "results": []}

    fts_query = build_fts_query(query)
    if not fts_query:
        return {"ok": True, "query": query, "results": []}

    safe_limit = max(1, min(limit, 50))
    con = sqlite3.connect(f"{db_path.resolve().as_uri()}?mode=ro", uri=True)
    try:
        rows = con.execute(
            """
            SELECT
                rel_path,
                kind,
                title,
                snippet(l3_docs, 3, '[', ']', ' ... ', 20) AS excerpt,
                bm25(l3_docs, 0.0, 0.0, 3.0, 1.0) AS score
            FROM l3_docs
            WHERE l3_docs MATCH ?
            ORDER BY score ASC, rel_path ASC
            LIMIT ?
            """,
            (fts_query, safe_limit),
        ).fetchall()
    finally:
        con.close()

    results = [
        {
            "rel_path": str(row[0]),
            "kind": str(row[1]),
            "title": str(row[2]),
            "snippet": str(row[3]),
            "score": float(row[4]),
        }
        for row in rows
    ]
    return {"ok": True, "query": query, "results": results}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Amora Level 3 SQLite3 FTS5 indexer.")
    sub = parser.add_subparsers(dest="command", required=True)

    rebuild_p = sub.add_parser("rebuild")
    rebuild_p.add_argument("--l3-dir", required=True, type=Path)
    rebuild_p.add_argument("--db", required=True, type=Path)

    status_p = sub.add_parser("status")
    status_p.add_argument("--l3-dir", required=True, type=Path)
    status_p.add_argument("--db", required=True, type=Path)

    search_p = sub.add_parser("search")
    search_p.add_argument("--db", required=True, type=Path)
    search_p.add_argument("--query", required=True)
    search_p.add_argument("--limit", type=int, default=8)

    args = parser.parse_args(argv)
    if args.command == "rebuild":
        result = cmd_rebuild(args.l3_dir, args.db)
    elif args.command == "status":
        result = cmd_status(args.l3_dir, args.db)
    elif args.command == "search":
        result = cmd_search(args.db, args.query, args.limit)
    else:
        parser.error(f"Unknown command: {args.command}")
        return 2

    print(json.dumps(result, ensure_ascii=True))
    return 0


if __name__ == "__main__":
    sys.exit(main())
