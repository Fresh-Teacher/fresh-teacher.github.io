import importlib.util
import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('document_audit', Path(__file__).resolve().parents[2] / 'scripts/audit-library-documents.py')
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class DocumentAuditTests(unittest.TestCase):
    def test_key_matches_known_stored_google_document(self):
        source = 'https://drive.google.com/file/d/1-zTwSDDxY1Nl2rxBkdIK5U22PADv9iJg/view?usp=sharing'
        self.assertEqual(audit.stored_key(source), 'docs/b672cbc81de741194337')

    def test_query_extension_and_source_hash_preserved(self):
        source = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2Ffile.PDF'
        self.assertTrue(audit.stored_key(source).endswith('.pdf'))
        self.assertNotEqual(audit.stored_key(source), audit.stored_key(source.replace('%2F', '/')))

    def test_foreign_github_and_videos_not_migratable(self):
        for source in ['https://raw.githubusercontent.com/other/repo/main/a.pdf', 'https://youtu.be/test']:
            self.assertIsNone(audit.stored_key(source))

    def test_recursive_inventory_deduplicates_and_preserves_all_references(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / 'src/data'
            folder.mkdir(parents=True)
            source = 'https://teacher.ac/test.pdf'
            (folder / 'a.json').write_text(json.dumps([{'item': {'pdfUrl': source, 'title': 'Test'}}, {'pdfUrl': 'https://youtu.be/test'}]))
            (folder / 'b.json').write_text(json.dumps({'abc': {'pdfUrl': source, 'title': 'Test'}}))
            rows, excluded = audit.collect_catalog(root)
            self.assertEqual(len(rows), 1)
            self.assertEqual(len(rows[0]['references']), 2)
            self.assertEqual(excluded['video_entries'], 1)

    def test_missing_storage_live_upstream_is_reupload(self):
        self.assertEqual(audit.classify({'state': 'missing'}, {'state': 'present'}), 'reupload')

    def test_both_confirmed_missing_only_produces_candidate(self):
        self.assertEqual(audit.classify({'state': 'missing'}, {'state': 'missing'}), 'prune_candidate')

    def test_blocks_timeouts_rate_limits_never_prune(self):
        for status in [403, 429, 503, None]:
            self.assertEqual(audit.classify({'state': 'missing'}, {'state': 'review', 'status': status}), 'manual_review')
            self.assertEqual(audit.classify({'state': 'review', 'status': status}, {'state': 'missing'}), 'manual_review')

    def test_present_storage_skips_upstream(self):
        calls = []
        def probe(url):
            calls.append(url)
            return {'state': 'present'}
        result = audit.audit({'source_url': 'https://teacher.ac/test.pdf', 'references': []}, probe)
        self.assertEqual(result['category'], 'cloudflare_present')
        self.assertEqual(len(calls), 1)

    def test_google_preview_is_converted_to_file_delivery(self):
        self.assertEqual(audit.upstream_url('https://drive.google.com/file/d/abc/view'), 'https://drive.google.com/uc?export=download&id=abc')
        self.assertEqual(audit.upstream_url('https://docs.google.com/document/d/abc/edit'), 'https://docs.google.com/document/d/abc/export?format=pdf')

    def test_missing_requires_repeated_unambiguous_results(self):
        probe = audit.Probe(attempts=2)
        with patch.object(probe, 'once', side_effect=[{'state': 'missing', 'status': 404}, {'state': 'review', 'status': 429}]), patch.object(audit.time, 'sleep'):
            self.assertEqual(probe('https://teacher.ac/a.pdf')['state'], 'review')
        with patch.object(probe, 'once', return_value={'state': 'missing', 'status': 404}), patch.object(audit.time, 'sleep'):
            self.assertEqual(probe('https://teacher.ac/a.pdf')['state'], 'missing')

    def test_reports_mark_partial_scan_and_escape_spreadsheet_formulas(self):
        with tempfile.TemporaryDirectory() as tmp:
            record = {'title': '=MALICIOUS()', 'source_url': 'https://teacher.ac/a.pdf', 'references': [], 'category': 'reupload'}
            summary = audit.reports(Path(tmp), [record], 10, {})
            self.assertFalse(summary['complete'])
            self.assertEqual(summary['pending_documents'], 9)
            self.assertIn("'=MALICIOUS()", (Path(tmp) / 'reupload.csv').read_text())
            self.assertEqual(len(json.loads((Path(tmp) / 'reupload.json').read_text())), 1)

    def test_http_probe_rejects_html_and_reads_at_most_four_kibibytes(self):
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200)
                self.send_header('Content-Type', 'text/html' if self.path == '/html' else 'application/pdf')
                self.end_headers()
                self.wfile.write(b'<html>captcha</html>' if self.path == '/html' else b'%PDF-1.5\n' + b'x' * 8192)
            def log_message(self, *args):
                pass
        server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            base = f'http://127.0.0.1:{server.server_port}'
            probe = audit.Probe(interval=0)
            self.assertEqual(probe.once(base + '/html')['state'], 'review')
            self.assertEqual(probe.once(base + '/pdf')['state'], 'present')
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == '__main__':
    unittest.main()
