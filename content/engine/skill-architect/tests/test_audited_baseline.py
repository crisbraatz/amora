"""Automated tests for audited SkillSpector baseline integrity and mandatory scanner mode."""

import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock

sys.dont_write_bytecode = True

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from curation_common import compute_sha256  # noqa: E402
from scaffold_skill import scaffold_skill  # noqa: E402
from security_scan import scan_path  # noqa: E402
from validate_skill import validate_generated_skill as validate_skill  # noqa: E402


class TestAuditedBaselineAndMandatoryScanner(unittest.TestCase):
    def test_require_skillspector_fails_closed_when_missing(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "sample"
            target.mkdir()
            (target / "README.md").write_text("# Clean\n", encoding="utf-8")
            with mock.patch("security_scan.find_executable", return_value=None):
                result = scan_path(target, auto_install=False, require_skillspector=True)
            self.assertFalse(result["passed"])
            self.assertTrue(
                any(f["rule_id"] == "SKILLSPECTOR_UNAVAILABLE" for f in result["findings"]),
                f"Expected SKILLSPECTOR_UNAVAILABLE finding, got: {result['findings']}",
            )

    def test_validator_rejects_untracked_or_tampered_security_baseline(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            scaffold_skill(
                root,
                "baseline-check-skill",
                "Verifies audited security baseline tamper detection.",
            )
            skill_dir = root / "baseline-check-skill"
            baseline_file = skill_dir / "security-baseline.json"
            baseline_file.write_text('{"entries": []}\n', encoding="utf-8")

            # Untracked baseline without manifest.json record must fail
            res_untracked = validate_skill(skill_dir, auto_install_scanner=False)
            self.assertFalse(res_untracked["valid"])
            self.assertTrue(
                any("security_baseline" in err for err in res_untracked["errors"]),
                res_untracked["errors"],
            )

            # Matching manifest record with wrong sha256 must fail
            manifest_path = skill_dir / "manifest.json"
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            manifest["security_baseline"] = {
                "path": "security-baseline.json",
                "sha256": "0" * 64,
                "approved_by": "user",
                "reason": "Tamper test",
            }
            manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

            res_tampered = validate_skill(skill_dir, auto_install_scanner=False)
            self.assertFalse(res_tampered["valid"])
            self.assertTrue(
                any("SHA-256 mismatch" in err for err in res_tampered["errors"]),
                res_tampered["errors"],
            )

            # Valid hash passes baseline check (no baseline-specific errors)
            manifest["security_baseline"]["sha256"] = compute_sha256(baseline_file)
            manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
            res_hash_ok = validate_skill(skill_dir, auto_install_scanner=False)
            self.assertFalse(
                any("security_baseline" in err or "SHA-256 mismatch" in err for err in res_hash_ok["errors"]),
                res_hash_ok["errors"],
            )


if __name__ == "__main__":
    unittest.main()
