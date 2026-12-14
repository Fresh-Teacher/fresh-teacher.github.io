import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("prune", Path(__file__).resolve().parents[2] / "scripts/prune-documents-health.py")
pruner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pruner)


class DocumentPruneTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name)
        self.catalog = self.root / "catalog"
        self.catalog.mkdir()
        self.items = [
            {"title": "Missing", "pdfUrl": "https://example.org/missing.pdf"},
            {"title": "Restricted", "pdfUrl": "https://example.org/restricted.pdf"},
            {"title": "Working", "pdfUrl": "https://example.org/working.pdf"},
        ]
        (self.catalog / "index.json").write_text(json.dumps([{"key": "s4", "label": "S4", "count": 3}], indent=1) + "\n")
        (self.catalog / "s4.json").write_text(json.dumps(self.items, separators=(",", ":")) + "\n")
        self.results = self.root / "results.json"
        self.rows = [
            {"category": "s4", "title": item["title"], "url": item["pdfUrl"], "status": status}
            for item, status in zip(self.items, ["confirmed_missing", "review", "available"])
        ]
        self.results.write_text(json.dumps(self.rows))

    def tearDown(self):
        self.temporary.cleanup()

    def test_removes_only_confirmed_missing_and_updates_count(self):
        summary = pruner.prune(self.catalog, self.results, expected=1, apply=True)
        self.assertEqual(summary["removed"], 1)
        self.assertEqual(summary["remaining"], 2)
        kept = json.loads((self.catalog / "s4.json").read_text())
        self.assertEqual([item["title"] for item in kept], ["Restricted", "Working"])
        index = json.loads((self.catalog / "index.json").read_text())
        self.assertEqual(index[0]["count"], 2)

    def test_dry_run_does_not_modify_catalog(self):
        before = (self.catalog / "s4.json").read_bytes()
        summary = pruner.prune(self.catalog, self.results, expected=1)
        self.assertTrue(summary["dryRun"])
        self.assertEqual((self.catalog / "s4.json").read_bytes(), before)

    def test_targeted_audit_preserves_unaudited_provider_records(self):
        self.rows[1]["status"] = "not_checked"
        self.results.write_text(json.dumps(self.rows))
        summary = pruner.prune(self.catalog, self.results, expected=1, apply=True)
        self.assertEqual(summary["removed"], 1)
        self.assertEqual(json.loads((self.catalog / "s4.json").read_text()), self.items[1:])

    def test_google_unavailable_and_restricted_are_never_pruned(self):
        self.rows[0]["status"] = "unavailable"
        self.rows[1]["status"] = "restricted"
        self.results.write_text(json.dumps(self.rows))
        summary = pruner.prune(self.catalog, self.results, expected=0, apply=True)
        self.assertEqual(summary["removed"], 0)
        self.assertEqual(json.loads((self.catalog / "s4.json").read_text()), self.items)

    def test_allows_an_audited_document_with_a_blank_title(self):
        self.items[0]["title"] = ""
        self.rows[0]["title"] = ""
        (self.catalog / "s4.json").write_text(json.dumps(self.items, separators=(",", ":")) + "\n")
        self.results.write_text(json.dumps(self.rows))
        summary = pruner.prune(self.catalog, self.results, expected=1, apply=True)
        self.assertEqual(summary["removed"], 1)
        self.assertEqual(len(json.loads((self.catalog / "s4.json").read_text())), 2)

    def test_explicit_google_exclusion_preserves_other_restrictions_and_uncertainty(self):
        urls = ["https://drive.google.com/open?id=private", "https://youtu.be/restricted", "https://docs.google.com/document/d/timeout"]
        for item, row, url, status in zip(self.items, self.rows, urls, ["restricted", "restricted", "review"]):
            item["pdfUrl"] = url
            row.update(url=url, status=status, host="drive.google.com")
        (self.catalog / "s4.json").write_text(json.dumps(self.items))
        self.results.write_text(json.dumps(self.rows))
        summary = pruner.prune(self.catalog, self.results, expected=1, apply=True, prune_restricted_google=True)
        self.assertEqual(summary["restrictedGoogleExcluded"], 1)
        self.assertEqual(summary["confirmedMissingRemoved"], 0)
        self.assertEqual(json.loads((self.catalog / "s4.json").read_text()), self.items[1:])

    def test_explicit_google_exclusion_requires_expected_count(self):
        with self.assertRaisesRegex(ValueError, "explicit expected count"):
            pruner.prune(self.catalog, self.results, apply=True, prune_restricted_google=True)
        self.assertEqual(json.loads((self.catalog / "s4.json").read_text()), self.items)

    def test_explicit_exclusion_still_preserves_google_unavailable(self):
        self.items[0]["pdfUrl"] = "https://drive.google.com/file/d/hidden/view"
        self.rows[0].update(url=self.items[0]["pdfUrl"], status="unavailable")
        self.rows[1]["status"] = "not_checked"
        (self.catalog / "s4.json").write_text(json.dumps(self.items))
        self.results.write_text(json.dumps(self.rows))
        summary = pruner.prune(self.catalog, self.results, expected=0, apply=True, prune_restricted_google=True)
        self.assertEqual(summary["removed"], 0)
        self.assertEqual(json.loads((self.catalog / "s4.json").read_text()), self.items)

    def test_refuses_an_unexpected_missing_count(self):
        with self.assertRaisesRegex(ValueError, "Expected 2 confirmed-missing entries, found 1"):
            pruner.prune(self.catalog, self.results, expected=2, apply=True)
        self.assertEqual(json.loads((self.catalog / "s4.json").read_text()), self.items)

    def test_refuses_a_catalog_that_changed_since_the_audit(self):
        self.rows[1]["title"] = "Old title"
        self.results.write_text(json.dumps(self.rows))
        with self.assertRaisesRegex(ValueError, "Catalog differs from the audited snapshot"):
            pruner.prune(self.catalog, self.results, expected=1, apply=True)
        self.assertEqual(json.loads((self.catalog / "s4.json").read_text()), self.items)


if __name__ == "__main__":
    unittest.main()
