import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT_PATH = Path(__file__).resolve().parents[1] / "l3_index.py"


def run_cli(*args: str) -> dict:
    proc = subprocess.run(
        [sys.executable, str(SCRIPT_PATH), *args],
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


class TestL3Index(unittest.TestCase):
    def test_rebuild_status_and_search(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            l3_dir = root / "business-domain"
            (l3_dir / "references" / "features").mkdir(parents=True)
            (l3_dir / "references" / "decisions").mkdir(parents=True)

            (l3_dir / "SKILL.md").write_text(
                "# Acme Storefront Business Domain\n\nCore domain overview for order checkout.\n",
                encoding="utf-8",
            )
            (l3_dir / "references" / "features" / "k7m2-checkout.md").write_text(
                "# Express Checkout\n\nCustomers pay with Pix or credit card with idempotent retry.\n",
                encoding="utf-8",
            )
            (l3_dir / "references" / "decisions" / "a4n9-event-bus.md").write_text(
                "# Decision: Asynchronous Billing Outbox\n\nUse transactional outbox before publishing events.\n",
                encoding="utf-8",
            )

            db_path = root / "cache" / "l3-index.sqlite"

            before = run_cli("status", "--l3-dir", str(l3_dir), "--db", str(db_path))
            self.assertFalse(before["exists"])
            self.assertFalse(before["fresh"])
            self.assertEqual(before["doc_count"], 3)

            built = run_cli("rebuild", "--l3-dir", str(l3_dir), "--db", str(db_path))
            self.assertTrue(built["ok"])
            self.assertEqual(built["doc_count"], 3)
            self.assertTrue(db_path.exists())

            after = run_cli("status", "--l3-dir", str(l3_dir), "--db", str(db_path))
            self.assertTrue(after["exists"])
            self.assertTrue(after["fresh"])

            hits = run_cli("search", "--db", str(db_path), "--query", "idempotent checkout!", "--limit", "5")
            self.assertTrue(hits["ok"])
            self.assertGreaterEqual(len(hits["results"]), 1)
            self.assertEqual(hits["results"][0]["rel_path"], "references/features/k7m2-checkout.md")
            self.assertEqual(hits["results"][0]["kind"], "feature")

            # Modifying a Markdown file immediately marks the index stale
            (l3_dir / "references" / "features" / "k7m2-checkout.md").write_text(
                "# Express Checkout\n\nUpdated with instant refund webhook support.\n",
                encoding="utf-8",
            )
            stale = run_cli("status", "--l3-dir", str(l3_dir), "--db", str(db_path))
            self.assertTrue(stale["exists"])
            self.assertFalse(stale["fresh"])

    def test_search_handles_punctuation_and_empty_queries(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            l3_dir = root / "business-domain"
            l3_dir.mkdir(parents=True)
            (l3_dir / "SKILL.md").write_text("# Billing\n\nInvoice reconciliation.\n", encoding="utf-8")
            db_path = root / "l3.sqlite"

            run_cli("rebuild", "--l3-dir", str(l3_dir), "--db", str(db_path))
            empty = run_cli("search", "--db", str(db_path), "--query", "!!! --- ***")
            self.assertEqual(empty["results"], [])


if __name__ == "__main__":
    unittest.main()
