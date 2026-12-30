import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("health", Path(__file__).resolve().parents[2] / "scripts/check-documents-health.py")
health = importlib.util.module_from_spec(spec)
spec.loader.exec_module(health)


class DocumentHealthTest(unittest.TestCase):
    entry = {"url": "https://sharebility.net/example.pdf", "title": "Example", "category": "s4", "host": "sharebility.net"}

    def response(self, status, content="application/pdf"):
        return {"httpStatus": status, "contentType": content, "finalUrl": self.entry["url"], "error": "", "body": ""}

    def test_repeated_404_is_missing(self):
        result = health.check(self.entry, lambda *_: self.response(404), lambda _: None)
        self.assertEqual(result["status"], "confirmed_missing")
        self.assertEqual(result["observations"], [404, 404])

    def test_repeated_410_is_missing(self):
        self.assertEqual(health.check(self.entry, lambda *_: self.response(410), lambda _: None)["status"], "confirmed_missing")

    def test_temporary_errors_are_not_missing(self):
        for status in [0, 429, 500, 520]:
            with self.subTest(status=status):
                self.assertEqual(health.check(self.entry, lambda *_: self.response(status), lambda _: None)["status"], "review")

    def test_restricted_access_is_not_deletion(self):
        for status in [401, 403]:
            self.assertEqual(health.check(self.entry, lambda *_: self.response(status), lambda _: None)["status"], "review")

    def test_html_200_is_not_a_working_document(self):
        self.assertEqual(health.check(self.entry, lambda *_: self.response(200, "text/html"), lambda _: None)["status"], "review")

    def test_head_failure_falls_back_to_get(self):
        result = health.check(self.entry, lambda _, method: self.response(405 if method == "HEAD" else 206), lambda _: None)
        self.assertEqual(result["status"], "available")

    def test_recovery_cancels_missing_classification(self):
        replies = iter([404, 404, 200])
        result = health.check(self.entry, lambda *_: self.response(next(replies)), lambda _: None)
        self.assertEqual(result["status"], "available")

    def test_category_metadata_is_not_a_document(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory)
            (path / "index.json").write_text('[{"key":"s4","count":1}]')
            (path / "s4.json").write_text('[{"title":"Example","pdfUrl":"https://example.org/file.pdf"}]')
            self.assertEqual(len(health.entries(path)), 1)

    def test_targeted_hosts_leave_other_providers_unchecked(self):
        youtube = {**self.entry, "url": "https://www.youtube.com/watch?v=abcdefghijk", "host": "www.youtube.com"}
        drive = {**self.entry, "url": "https://drive.google.com/file/d/example/view", "host": "drive.google.com"}
        catalog = [self.entry, youtube, drive]
        self.assertEqual(health.selected_entries(catalog, ["youtube.com", "youtu.be"]), [youtube])
        self.assertEqual(health.selected_entries(catalog, []), catalog)

    def test_youtube_403_is_review_not_safe_to_prune(self):
        entry = {**self.entry, "url": "https://youtu.be/abcdefghijk", "host": "youtu.be"}
        calls = []
        def request(url, method):
            calls.append((url, method))
            return self.response(403, "application/json")
        result = health.check(entry, request, lambda _: None)
        self.assertEqual(result["status"], "review")
        self.assertEqual(result["observations"], [403, 403, 403])
        self.assertTrue(all(url.startswith("https://www.youtube.com/oembed?") and method == "GET" for url, method in calls))

    def test_report_keeps_unchecked_separate_and_never_edits_catalog(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory)
            health.write_reports(path, [self.entry], {})
            import json
            summary = json.loads((path / "summary.json").read_text())
            self.assertEqual(summary["counts"], {"not_checked": 1})
            self.assertFalse(summary["catalogModified"])

    def google_result(self, status=200, body="", final_host="drive.google.com", content="text/html"):
        entry = {**self.entry, "url": "https://drive.google.com/file/d/example/view", "host": "drive.google.com"}
        response = {**self.response(status, content), "body": body, "finalUrl": f"https://{final_host}/example"}
        return health.check(entry, lambda *_: response, lambda _: None)

    def test_google_public_viewer_metadata_is_available(self):
        self.assertEqual(self.google_result(body='<meta property="og:title" content="Workbook">')["status"], "available")

    def test_google_access_wall_overrides_metadata(self):
        self.assertEqual(self.google_result(body='<meta property="og:title" content="Workbook">You need access')["status"], "restricted")

    def test_google_signin_redirect_is_restricted(self):
        self.assertEqual(self.google_result(final_host="accounts.google.com")["status"], "restricted")

    def test_google_permission_status_is_restricted(self):
        for status in (401, 403):
            self.assertEqual(self.google_result(status=status)["status"], "restricted")

    def test_google_repeated_404_is_not_deletion_evidence(self):
        result = self.google_result(status=404)
        self.assertEqual(result["status"], "unavailable")
        self.assertEqual(result["observations"], [404, 404])

    def test_google_quota_and_unknown_html_need_review(self):
        for body in ("Download quota exceeded", "Unknown Google interstitial"):
            self.assertEqual(self.google_result(body=body)["status"], "review")

    def test_google_file_bytes_are_available(self):
        self.assertEqual(self.google_result(content="application/pdf", body="%PDF-1.7")["status"], "available")


if __name__ == "__main__":
    unittest.main()