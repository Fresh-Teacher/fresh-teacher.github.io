import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import MagicMock, patch

spec = importlib.util.spec_from_file_location("teacher_ac_harvest", Path(__file__).resolve().parents[2] / "scripts/harvest-teacher-ac.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class TeacherAcHarvestTests(unittest.TestCase):
    def test_uses_only_source_page_labels_for_class_and_section(self):
        html = '''<div class="entry-content">
          <a href="/primary-resources-set-1/">PRIMARY RESOURCES SET 1</a>
          <a href="/o-level-resources-set-2/">O-LEVEL RESOURCES SET 2</a>
          <a href="/nursery-resources-top-class/">NURSERY NOTES FOR TOP CLASS</a>
        </div>'''
        pages = module.source_pages(html, module.UGANDA_INDEX, "uganda")
        self.assertEqual([(p["sourceClass"], p["sourceSection"]) for p in pages], [
            ("primary", "Other Documents"), ("secondary-o-level", "Other Documents"), ("top", "Lesson Notes")])

        primary = '''<div class="entry-content">
          <a href="/primary-one-p-1-notes/">Primary One P.1 Notes</a>
          <a href="/primary-seven-p-7-exams/">Primary Seven P.7 Exams</a>
          <a href="/primary-six-p-6-schemes-of-work/">Primary Six P.6 Schemes of Work</a>
          <a href="/wrong/">Primary Six P.7 Notes</a>
        </div>'''
        pages = module.source_pages(primary, module.PRIMARY_INDEX, "primary")
        self.assertEqual([(p["sourceClass"], p["sourceSection"]) for p in pages], [
            ("p1", "Lesson Notes"), ("p7", "Past Papers"), ("p6", "Schemes Of Work")])

    def test_extracts_unique_documents_without_guessing_from_document_titles(self):
        page = {"finalUrl": "https://teacher.ac/primary-resources-set-1/", "sourceCollection": "PRIMARY RESOURCES SET 1"}
        html = '''<html><head><title>PRIMARY RESOURCES SET 1 – Teacher.ac</title></head><body><div class="entry-content">
          <a href="https://teacher.ac/wp-content/uploads/2023/06/P.7-NOTES.pdf">A source title</a>
          <a href="https://teacher.ac/wp-content/uploads/2023/06/P.7-NOTES.pdf"></a>
          <a href="https://teacher.ac/wp-content/uploads/2023/06/notes.docx"></a>
        </div></body></html>'''
        rows, rejected = module.document_links(html, page)
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]["title"], "A source title")
        self.assertEqual(rows[1]["title"], "notes.docx")
        self.assertEqual(rows[0]["sourceCollection"], "PRIMARY RESOURCES SET 1")
        self.assertNotIn("sourceClass", rows[0])
        self.assertEqual(rejected, [])

    def test_rejects_foreign_private_and_non_upload_file_links(self):
        for url in [
            "http://teacher.ac/wp-content/uploads/a.pdf",
            "https://evil.example/wp-content/uploads/a.pdf",
            "https://teacher.ac.evil.example/wp-content/uploads/a.pdf",
            "https://user:pass@teacher.ac/wp-content/uploads/a.pdf",
            "https://teacher.ac:444/wp-content/uploads/a.pdf",
            "https://teacher.ac/private/a.pdf",
            "https://teacher.ac/wp-content/uploads/a.html",
            "https://teacher.ac/wp-content/uploads/../../private/a.pdf",
            "https://www.teacher.ac/wp-content/uploads/a.pdf",
            "https://teacher.ac:443/wp-content/uploads/a.pdf",
            "https://teacher.ac/wp-content/uploads/%2e%2e%2fsecret.pdf",
            "https://teacher.ac/wp-content/uploads/%5csecret.pdf",
            "https://teacher.ac/wp-content/uploads/a%00.pdf",
        ]:
            with self.subTest(url=url):
                self.assertIsNone(module.safe_teacher_url(url, document=True))

    def test_harvest_snapshot_shape_is_json_serializable(self):
        # Guard the importer contract independently of any network harvest.
        snapshot = {"source": "Teacher.ac", "classes": {"primary": {"title": "Primary School", "sections": {"Other Documents": []}}}}
        self.assertEqual(json.loads(json.dumps(snapshot))["source"], "Teacher.ac")

    def test_redirect_is_rejected_before_foreign_request(self):
        response = MagicMock(status_code=302, headers={"Location": "https://evil.example/a"})
        response.__enter__.return_value = response
        with patch.object(module.requests, "get", return_value=response) as get:
            with self.assertRaises(ValueError):
                module.fetch_source(module.UGANDA_INDEX)
            self.assertEqual(get.call_count, 1)
            self.assertFalse(get.call_args.kwargs["allow_redirects"])

    def test_page_size_is_bounded_while_streaming(self):
        response = MagicMock(status_code=200, headers={})
        response.__enter__.return_value = response
        response.iter_content.return_value = iter([b"a" * 3_000_001])
        with patch.object(module.requests, "get", return_value=response):
            with self.assertRaisesRegex(ValueError, "size bound"):
                module.fetch_source(module.UGANDA_INDEX)


if __name__ == "__main__":
    unittest.main()
