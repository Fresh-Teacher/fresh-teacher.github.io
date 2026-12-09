import unittest
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch
from import_mobifliks_luganda import (
    parse_english_name, parse_listing, extract_download, merge_catalog, validate_stream, main,
)


class EnglishImportTests(unittest.TestCase):
    def test_normalizes_language_typos(self):
        self.assertEqual(parse_english_name('Alarum (2025 - Englsih)'), {'title': 'Alarum', 'year': 2025})
        self.assertEqual(parse_english_name('The Clean Up Crew (2024 - Engllish)'), {'title': 'The Clean Up Crew', 'year': 2024})

    def test_missing_language_label_allowed(self):
        self.assertEqual(parse_english_name('Alienoid (2022)'), {'title': 'Alienoid', 'year': 2022})

    def test_missing_year_rejected(self):
        self.assertIsNone(parse_english_name('Alienoid (English)'))

    def test_translated_release_rejected(self):
        self.assertIsNone(parse_english_name('Alienoid (2022 - VJ Junior - Luganda)'))

    def test_only_category_two_grid(self):
        rows, next_page = parse_listing('''<section class="section background-white">
          <a href="?vid_id=1&amp;cat_id=2&amp;vid_name=Alienoid (2022)">Movie</a>
          <a href="?vid_id=2&amp;cat_id=4&amp;vid_name=Other (2022)">Other</a>
          </section><a href="displayvideos.php?page=3&amp;cat_id=2">Next</a>''', 2, 2)
        self.assertEqual([row['vid_id'] for row in rows], [1])
        self.assertEqual(next_page, 3)

    def test_exact_english_link_only(self):
        href = 'https://mobifliks.info/downloadmp4.php?file=english/Alienoid%202022.mp4'
        self.assertEqual(extract_download(f'<a href="{href}">Download</a>', 'english'), href)
        self.assertIsNone(extract_download(f'<a href="{href.replace("english/", "luganda/")}">Download</a>', 'english'))
        self.assertIsNone(extract_download(f'<a href="{href.replace("english/", "english/../")}">Download</a>', 'english'))

    def test_english_merge_has_no_vj_and_deduplicates(self):
        row = {'title': 'Alienoid', 'year': 2022, 'status': 'resolved', 'validation': {'verified': True},
               'href': 'https://mobifliks.info/downloadmp4.php?file=english/Alienoid.mp4'}
        merged, added = merge_catalog([], [row, dict(row)], 2, 'english')
        self.assertEqual(added, 1)
        self.assertNotIn('vj', merged[0])
        self.assertEqual(merged[0]['year'], 2022)

    def test_unverified_english_stream_not_merged(self):
        row = {'title': 'Alienoid', 'year': 2022, 'status': 'stream_unverified',
               'validation': {'verified': False}, 'href': 'https://mobifliks.info/downloadmp4.php?file=english/Alienoid.mp4'}
        self.assertEqual(merge_catalog([], [row], 2, 'english'), ([], 0))

    def test_pipeline_rejects_metadata_mismatch_before_validation(self):
        listing = '''<section class="section background-white">
          <a href="?vid_id=1&amp;cat_id=2&amp;vid_name=Alienoid (2022)">Movie</a></section>'''
        empty = '<section class="section background-white"></section>'
        movie = '''<meta property="og:title" content="Other Movie (2022 - English)">
          <a href="https://mobifliks.info/downloadmp4.php?file=english/Other.mp4">Download</a>'''
        with TemporaryDirectory() as folder:
            root = Path(folder)
            catalog = root / 'src/data/freshflix/non-translated-movies.json'
            catalog.parent.mkdir(parents=True)
            catalog.write_text('[]')
            argv = ['import', '--cache', str(root / 'cache'), '--review', str(root / 'report.json'), '--merge']
            with patch('sys.argv', argv), patch('import_mobifliks_luganda.ROOT', root), \
                 patch('import_mobifliks_luganda.fetch', side_effect=[listing, empty, movie]), \
                 patch('import_mobifliks_luganda.time.sleep'), \
                 patch('import_mobifliks_luganda.validate_stream') as validate:
                main(2)
            self.assertEqual(json.loads(catalog.read_text()), [])
            self.assertEqual(json.loads((root / 'report.json').read_text())['movies'][0]['status'], 'metadata_mismatch')
            validate.assert_not_called()

    def test_interrupted_discovery_cannot_publish_catalog(self):
        listing = '''<section class="section background-white">
          <a href="?vid_id=1&amp;cat_id=2&amp;vid_name=Alienoid (2022)">Movie</a></section>'''
        with TemporaryDirectory() as folder:
            root = Path(folder)
            catalog = root / 'src/data/freshflix/non-translated-movies.json'
            catalog.parent.mkdir(parents=True)
            catalog.write_text('[]')
            argv = ['import', '--cache', str(root / 'cache'), '--review', str(root / 'report.json'), '--merge']
            with patch('sys.argv', argv), patch('import_mobifliks_luganda.ROOT', root), \
                 patch('import_mobifliks_luganda.fetch', side_effect=[listing, RuntimeError('Interrupted')]), \
                 patch('import_mobifliks_luganda.time.sleep'):
                with self.assertRaises(RuntimeError):
                    main(2)
            self.assertEqual(catalog.read_text(), '[]')

    @patch('import_mobifliks_luganda.requests.head')
    @patch('import_mobifliks_luganda.requests.get')
    def test_english_validation_uses_same_byte_checks(self, get, head):
        metadata = Mock(status_code=200, headers={'Content-Type': 'application/octet-stream', 'Content-Length': '20000000'})
        metadata.__enter__ = Mock(return_value=metadata)
        metadata.__exit__ = Mock(return_value=False)
        head.return_value = metadata
        response = Mock(status_code=206)
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        get.return_value = response
        href = 'https://mobifliks.info/downloadmp4.php?file=english/Alienoid.mp4'
        response.iter_content.return_value = iter([b'\x00\x00\x00\x20ftypisom'])
        self.assertTrue(validate_stream(href, 'english')['verified'])
        response.iter_content.return_value = iter([b'<html>payment</html>'])
        self.assertFalse(validate_stream(href, 'english')['verified'])


if __name__ == '__main__':
    unittest.main()