import importlib.util
import gzip
from collections import Counter
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('youtube_exclusions', Path(__file__).resolve().parents[2] / 'scripts/exclude-reviewed-youtube.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class YouTubeExclusionsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.catalog = self.root / 'catalog'
        self.catalog.mkdir()
        self.items = [
            {'title': 'Restricted video', 'pdfUrl': 'https://youtu.be/abcdefghijk'},
            {'title': 'Working video', 'pdfUrl': 'https://youtu.be/lmnopqrstuv'},
            {'title': 'Google timeout', 'pdfUrl': 'https://drive.google.com/file/d/timeout/view'},
            {'title': 'Unaudited file', 'pdfUrl': 'https://example.org/file.pdf'},
        ]
        (self.catalog / 'index.json').write_text(json.dumps([{'key': 'p6', 'count': 4}]))
        (self.catalog / 'p6.json').write_text(json.dumps(self.items))
        self.snapshot = [dict(category='p6', title=i['title'], url=i['pdfUrl'], status=s) for i, s in zip(self.items, ['review', 'available', 'review', 'not_checked'])]
        self.results = self.snapshot[:2]
        self.archive = self.root / 'archive'

    def tearDown(self):
        self.tmp.cleanup()

    def run_exclusion(self, expected=1, apply=True):
        return module.exclude(self.catalog, self.snapshot, self.results, self.archive, expected, apply)

    def test_excludes_only_approved_review_and_archives_original(self):
        self.assertEqual(self.run_exclusion()['excludedYouTubeRecords'], 1)
        self.assertEqual(json.loads((self.catalog / 'p6.json').read_text()), self.items[1:])
        self.assertEqual(json.loads((self.archive / 'removed-records.json').read_text())[0]['item'], self.items[0])
        self.assertEqual(json.loads((self.catalog / 'index.json').read_text())[0]['count'], 3)

    def test_dry_run_leaves_catalog_and_archive_untouched(self):
        self.run_exclusion(apply=False)
        self.assertFalse(self.archive.exists())
        self.assertEqual(json.loads((self.catalog / 'p6.json').read_text()), self.items)

    def test_requires_exact_expected_count(self):
        with self.assertRaisesRegex(ValueError, 'Expected 2'):
            self.run_exclusion(expected=2)
        self.assertFalse(self.archive.exists())

    def test_refuses_changed_full_catalog(self):
        self.snapshot[-1]['title'] = 'Changed'
        with self.assertRaisesRegex(ValueError, 'full audited snapshot'):
            self.run_exclusion()

    def test_refuses_incomplete_youtube_report(self):
        self.results = self.results[:1]
        with self.assertRaisesRegex(ValueError, 'complete current YouTube catalog'):
            self.run_exclusion()

    def test_malformed_url_is_not_guessed_as_a_valid_id(self):
        url = 'https://youtu.be/abcdefghijkhttps://youtu.be/abcdefghijk'
        self.items[0]['pdfUrl'] = url
        self.snapshot[0]['url'] = url
        (self.catalog / 'p6.json').write_text(json.dumps(self.items))
        self.assertEqual(self.run_exclusion()['excludedVideoIds'], [])


class AppliedCatalogExclusionsTest(unittest.TestCase):
    def test_preserves_every_nonexcluded_record_and_exact_counts(self):
        root = Path(__file__).resolve().parents[2]
        archive = root / '.lovable/audits/youtube-exclusions-20261213'
        with gzip.open(archive / 'catalog-snapshot.json.gz', 'rt') as file:
            before = json.load(file)
        removed = json.loads((archive / 'removed-records.json').read_text())
        index = json.loads((root / 'src/data/new-documents/index.json').read_text())
        current = Counter()
        for category in index:
            items = json.loads((root / 'src/data/new-documents' / (category['key'] + '.json')).read_text())
            self.assertEqual(category['count'], len(items))
            current.update((category['key'], item['title'], item['pdfUrl']) for item in items)
        excluded = Counter((r['category'], r['item']['title'], r['item']['pdfUrl']) for r in removed)
        self.assertEqual(current, Counter((r['category'], r['title'], r['url']) for r in before) - excluded)
        self.assertEqual(len(removed), 48)
        self.assertEqual(sum(current.values()), 60147)
        for row in before:
            if row['status'] in {'available', 'review', 'not_checked'} and (row['category'], row['title'], row['url']) not in excluded:
                self.assertEqual(current[(row['category'], row['title'], row['url'])], 1)
        google_review = [r for r in before if r['status'] == 'review' and 'google.com' in r['url']]
        self.assertEqual(len(google_review), 4)


if __name__ == '__main__':
    unittest.main()