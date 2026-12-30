import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("classify_google", ROOT / "scripts/classify-google-documents.py")
classifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(classifier)


def item(title="", description="Primary Four — Mathematics"):
    return {"title": title, "description": description, "price": "", "pdfUrl": "https://drive.google.com/file/d/example/view"}


class GoogleClassificationTest(unittest.TestCase):
    def test_class_and_resource_type_come_from_source_category(self):
        result = classifier.classify("p4-past-papers", item())
        self.assertEqual((result["class"], result["resourceType"], result["subject"]), ("P4", "Past Papers", "Mathematics"))
        self.assertEqual(result["placement"], "class_resource_subject")
        self.assertEqual(result["fallbackRoute"], "/more/p4-past-papers")

    def test_description_combined_social_students_label_is_not_split(self):
        result = classifier.classify("p4-notes", item(description="Primary Four — Social Studies With Religious Education"))
        self.assertEqual(result["subject"], "Social Studies")
        self.assertEqual(result["subjectSource"], "description")

    def test_title_is_used_only_when_description_has_no_subject_label(self):
        result = classifier.classify("alevel-general", item("A Level Biology Notes", "A-Level (All Classes)"))
        self.assertEqual(result["subject"], "Biology")
        self.assertEqual(result["subjectSource"], "title")
        self.assertEqual(result["placement"], "class_resource_fallback")

    def test_underscored_title_can_supply_one_clear_subject(self):
        result = classifier.classify("general", item("A Modern Dictionary of Geography_2", "General"))
        self.assertEqual(result["subject"], "Geography")
        self.assertEqual(result["subjectSource"], "title")

    def test_multiple_title_subjects_use_fallback_instead_of_guessing(self):
        result = classifier.classify("p4-past-papers", item("P4 Mathematics and English examination", "Primary Four"))
        self.assertIsNone(result["subject"])
        self.assertEqual(result["placement"], "subject_fallback")
        self.assertEqual(result["destination"], "P4 → Past Papers → Mixed or Unspecified Subjects")

    def test_explicit_other_subjects_label_does_not_guess_from_title(self):
        result = classifier.classify("s4", item("S4 Mathematics", "Senior Four — Other Subjects"))
        self.assertIsNone(result["subject"])
        self.assertEqual(result["subjectSource"], "fallback")

    def test_unknown_class_and_subject_use_general_fallback(self):
        result = classifier.classify("general", item("General revision booklet", "General"))
        self.assertEqual(result["placement"], "general_fallback")
        self.assertIsNone(result["fallbackRoute"])

    def test_current_catalog_exactly_matches_retained_audit(self):
        audit = ROOT / ".lovable/audits/google-prune-20261213/audit-results.json.gz"
        if not audit.exists():
            self.skipTest("Historical audit was not included in the remix; availability cannot be verified")
        report = classifier.build_report(
            ROOT / "src/data/new-documents",
            audit,
            expected_total=4402,
            expected_available=4398,
            expected_review=4,
        )
        self.assertEqual(len(report["documents"]), 4402)
        self.assertEqual(sum(report["placements"].values()), 4402)
        self.assertEqual(sum(report["subjects"].values()), 4402)
        self.assertTrue(report["dryRun"])
        self.assertFalse(report["catalogModified"])

    def test_changed_catalog_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            temporary = Path(directory)
            catalog = temporary / "catalog"
            catalog.mkdir()
            (catalog / "p4.json").write_text(json.dumps([item()]))
            audit = temporary / "audit.json"
            audit.write_text(json.dumps([{"category": "p4", "url": "https://drive.google.com/file/d/different/view", "status": "available"}]))
            with self.assertRaisesRegex(ValueError, "Catalog differs"):
                classifier.build_report(catalog, audit)

    def test_remixed_catalog_report_is_read_only_and_unverified(self):
        catalog = ROOT / "src/data/new-documents"
        before = {path.name: path.read_bytes() for path in catalog.glob("*.json")}
        report = classifier.build_report(catalog, expected_total=4402)
        self.assertEqual(report["total"], 4402)
        self.assertEqual(sum(report["placements"].values()), 4402)
        self.assertEqual(sum(report["subjects"].values()), 4402)
        self.assertEqual(sum(report["classes"].values()), 4402)
        self.assertEqual(sum(row["count"] for row in report["hierarchyCounts"]), 4402)
        self.assertEqual(report["verification"]["status"], "unverified")
        self.assertTrue(report["dryRun"])
        self.assertFalse(report["catalogModified"])
        self.assertEqual(before, {path.name: path.read_bytes() for path in catalog.glob("*.json")})

    def test_audit_counts_require_real_evidence(self):
        with self.assertRaisesRegex(ValueError, "require a real audit"):
            classifier.build_report(ROOT / "src/data/new-documents", expected_available=4398)

    def test_missing_audit_is_not_fabricated(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(FileNotFoundError):
                classifier.build_report(ROOT / "src/data/new-documents", Path(directory) / "missing.json")

    def test_exact_audit_multiset_and_status_counts(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            catalog = root / "catalog"
            catalog.mkdir()
            (catalog / "p4.json").write_text(json.dumps([item(), item()]))
            audit = root / "audit.json"
            rows = [{"category": "p4", "url": item()["pdfUrl"], "status": status} for status in ["available", "review"]]
            audit.write_text(json.dumps(rows))
            report = classifier.build_report(catalog, audit, expected_total=2, expected_available=1, expected_review=1)
            self.assertEqual(report["verification"]["counts"], {"available": 1, "review": 1})
            with self.assertRaisesRegex(ValueError, "Audit differs"):
                classifier.build_report(catalog, audit, expected_available=2)
            audit.write_text(json.dumps(rows[:1]))
            with self.assertRaisesRegex(ValueError, "Catalog differs"):
                classifier.build_report(catalog, audit)

    def test_class_known_but_type_unknown_stays_mixed(self):
        result = classifier.classify("p4", item("P4 revision notes", "Primary Four"))
        self.assertEqual(result["class"], "P4")
        self.assertIsNone(result["resourceType"])
        self.assertEqual(result["destination"], "P4 → Mixed Documents")
        self.assertEqual(result["fallbackRoute"], "/more/p4")

    def test_packages_and_exams_derive_type_from_source(self):
        for category, expected in [("packages-p4", "Holiday Packages"), ("exams-p4", "Examinations")]:
            result = classifier.classify(category, item())
            self.assertEqual((result["class"], result["resourceType"]), ("P4", expected))

    def test_multiple_classes_do_not_get_guessed_from_title(self):
        result = classifier.classify("primary-general", item("P4 and P5 Science Atlas", "Primary (All Classes)"))
        self.assertIsNone(result["class"])
        self.assertEqual(result["subject"], "Science")
        self.assertEqual(result["proposedFallbackRoute"], "/more/primary-general")
        self.assertEqual(result["currentBetaRoute"], "/new-documents/primary-general")

    def test_description_takes_priority_over_conflicting_title(self):
        result = classifier.classify("p4-past-papers", item("P4 English", "Primary Four — Mathematics"))
        self.assertEqual(result["subject"], "Mathematics")
        self.assertEqual(result["subjectSource"], "description")

    def test_explicit_all_subjects_title_stays_mixed(self):
        result = classifier.classify("p4-past-papers", item("P4 Science and All Subjects", "Primary Four"))
        self.assertIsNone(result["subject"])

    def test_religious_subject_aliases_are_not_combined(self):
        for title, expected in [("P4 IRE", "IRE"), ("P4 Christian Religious Education", "CRE"), ("P4 ICT", "ICT"), ("P4 M.T.C", "Mathematics"), ("P4 SST", "Social Studies")]:
            self.assertEqual(classifier.classify("p4-notes", item(title, "Primary Four"))["subject"], expected)


if __name__ == "__main__":
    unittest.main()
