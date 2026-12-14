import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("beta_import", Path(__file__).resolve().parents[2] / "scripts/import-beta-libraries.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

recovery_spec = importlib.util.spec_from_file_location("tutorview_recovery", Path(__file__).resolve().parents[2] / "scripts/recover-tutorview-links.py")
recovery = importlib.util.module_from_spec(recovery_spec)
recovery_spec.loader.exec_module(recovery)


class BetaImportTests(unittest.TestCase):
    def test_teacher_import_retains_broad_source_class_and_rejects_unsafe_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            (directory / "index.json").write_text(json.dumps([{"key": "primary-general", "label": "Primary", "count": 0}]))
            (directory / "primary-general.json").write_text("[]")
            source = {"title": "P.7 filename is not a class assignment", "pdfUrl": "https://teacher.ac/wp-content/uploads/P.7.pdf", "sourcePage": "https://teacher.ac/primary-resources-set-1/"}
            invalid = [{**source, "pdfUrl": url} for url in ["https://teacher.ac/private/a.pdf", "https://www.teacher.ac/wp-content/uploads/a.pdf", "https://teacher.ac:443/wp-content/uploads/a.pdf", "https://teacher.ac/wp-content/uploads/a.html"]]
            data = {"classes": {"primary": {"title": "Primary School", "sections": {"Other Documents": [source, source, *invalid]}}}}
            summary, rejected = module.import_library(data, directory, "teacher-ac")
            rows = json.loads((directory / "primary-general.json").read_text())
            self.assertEqual(len(rows), 1)
            self.assertEqual(rows[0]["sourceClass"], "primary")
            self.assertEqual(rows[0]["sourcePage"], source["sourcePage"])
            self.assertEqual(summary["duplicatePlacementsSkipped"], 1)
            self.assertEqual(len(rejected), 4)
            again, _ = module.import_library(data, directory, "teacher-ac")
            self.assertEqual(again.get("addedPlacements", 0), 0)

    def test_all_recovered_records_are_present_without_duplicate_file_placements(self):
        root = Path(__file__).resolve().parents[2]
        recovered = json.loads((root / '.lovable/imports/beta-libraries/tutorview-recovered.json').read_text())
        self.assertEqual(len(recovered), 223)
        self.assertEqual(json.loads((root / '.lovable/imports/beta-libraries/tutorview-unlinked.json').read_text()), [])
        categories = {}
        for entry in recovered:
            self.assertTrue(entry['recovered'])
            category = module.category_for(entry['sourceClass'], entry['sourceSection'])
            if category not in categories:
                categories[category] = json.loads((root / 'src/data/new-documents' / f'{category}.json').read_text())
            matches = [row for row in categories[category] if row.get('pdfUrl') == entry['record']['pdfUrl']]
            self.assertEqual(len(matches), 1, entry['record']['tutorviewId'])

    def test_recovers_primary_metadata_despite_trailing_thumbnail_error(self):
        payload = {"status": 200, "data": {"ID": 9338, "pdf_url": "https://api.tutorview.net/api/v1/main/r2_file?file=1653248052022052022.PDF&cat=pdf"}}
        data, noise = recovery.decode_metadata(" \n" + json.dumps(payload) + '{"message":"MagickWand failed"}', 9338)
        self.assertEqual(data["pdf_url"], payload["data"]["pdf_url"])
        self.assertTrue(noise)
        self.assertFalse(recovery.decode_metadata(json.dumps(payload), 9338)[1])

    def test_recovery_rejects_wrong_record_private_or_invalid_links(self):
        for record_id, status, url in [
            (1, 200, "https://api.tutorview.net/api/v1/main/r2_file?file=a.pdf"),
            (9338, 404, "https://api.tutorview.net/api/v1/main/r2_file?file=a.pdf"),
            (9338, 200, "https://evil.example/a.pdf"),
            (9338, 200, "https://api.tutorview.net/api/v1/main/protected-media/r2_file?file=a.pdf"),
            (9338, 200, "https://api.tutorview.net/api/v1/main/r2_file"),
        ]:
            with self.subTest(url=url, record_id=record_id, status=status), self.assertRaises(ValueError):
                recovery.decode_metadata(json.dumps({"status": status, "data": {"ID": record_id, "pdf_url": url}}), 9338)

    def test_source_class_and_section_mapping(self):
        for source, section, expected in [
            ("p7", "Lesson Notes", "p7-notes"), ("p1", "Past Papers", "p1-past-papers"),
            ("top", "Past Papers", "top-class-past-papers"), ("baby", "Holiday Packages", "packages-baby"),
            ("p6", "Schemes Of Work", "p6"), ("primary", "Past Papers", "primary-general"),
            ("secondary-a-level", "Lesson Notes", "alevel-general"),
            ("secondary-ordinary-level", "Past Papers", "olevel-general"),
            ("tertiary-bachelor-of-science", "Other Documents", "tertiary"),
            ("vocational-nursing", "Lesson Notes", "professional"),
        ]:
            with self.subTest(source=source, section=section):
                self.assertEqual(module.category_for(source, section), expected)

    def test_preserves_existing_and_metadata_skips_unlinked_and_deduplicates(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            original = {"title": "Existing", "description": "", "price": "", "pdfUrl": "https://original.example/a.pdf"}
            (directory / "index.json").write_text(json.dumps([{"key": "p1-notes", "label": "P1 Notes", "count": 1}]))
            (directory / "p1-notes.json").write_text(json.dumps([original]))
            item = {"title": " New ", "pdfUrl": "https://api.tutorview.net/api/v1/main/r2_file?file=a.pdf", "price": None, "sourcePage": "https://tutorview.net/source", "tutorviewId": 1}
            data = {"classes": {"p1": {"title": "Primary One", "sections": {"Lesson Notes": [item, item, {"title": "No link", "pdfUrl": ""}]}}}}
            summary, rejected = module.import_library(data, directory, "tutorview")
            rows = json.loads((directory / "p1-notes.json").read_text())
            self.assertEqual(rows[0], original)
            self.assertEqual(len(rows), 2)
            self.assertEqual(summary["addedPlacements"], 1)
            self.assertEqual(summary["duplicatePlacementsSkipped"], 1)
            self.assertEqual(len(rejected), 1)
            self.assertEqual(rows[1]["sourcePage"], item["sourcePage"])
            self.assertEqual(rows[1]["price"], "")
            self.assertIn("Primary One — Lesson Notes", rows[1]["description"])
            again, _ = module.import_library(data, directory, "tutorview")
            self.assertEqual(again.get("addedPlacements", 0), 0)
            self.assertEqual(json.loads((directory / "index.json").read_text())[0]["count"], 2)


if __name__ == "__main__":
    unittest.main()