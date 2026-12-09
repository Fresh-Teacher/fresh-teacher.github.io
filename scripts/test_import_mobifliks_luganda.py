import unittest
from unittest.mock import Mock, patch
from import_mobifliks_luganda import parse_name, parse_listing, extract_download, merge_catalog, validate_stream, download_export


class LugandaImportTests(unittest.TestCase):
    def test_older_luganda_names_and_unnamed_translations(self):
        for name in ['The BFG (2016 - VJ Junior - Luganda)', 'The BFG (2016 - Luganda VJ Junior)', 'The BFG (2016 - Luganda - VJ Junior)']:
            self.assertEqual(parse_name(name), {'title': 'The BFG', 'year': 2016, 'vj': 'VJ Junior'})
        self.assertEqual(parse_name('Rampage (2018 - Luganda)'), {'title': 'Rampage', 'year': 2018, 'vj': 'Luganda Translated'})
        self.assertIsNone(parse_name('Skyscraper (Luganda - ICE.P)'))
        self.assertEqual(parse_name('Black hunting (VJ Muba - 2023 - Luganda)'), {'title': 'Black hunting', 'year': 2023, 'vj': 'VJ Muba'})
        self.assertEqual(parse_name('Wonderwell (2023 - VJ Soul - Luganda'), {'title': 'Wonderwell', 'year': 2023, 'vj': 'VJ Soul'})
        self.assertEqual(parse_name('The Ash Lad (2019 - VJ )'), {'title': 'The Ash Lad', 'year': 2019, 'vj': 'Luganda Translated'})

    def test_only_category_four_main_grid_ids(self):
        html = '''<section><a href="downloadvideo.php?vid_id=1&cat_id=4">Featured</a></section>
        <section class="section background-white">
        <a href="downloadvideo.php?vid_id=9147&cat_id=4&vid_name=The BFG (2016 - VJ Junior - Luganda)">BFG</a>
        <a href="downloadvideo.php?vid_id=9147&cat_id=4&vid_name=The BFG (2016 - VJ Junior - Luganda)">Image</a>
        <a href="downloadvideo.php?vid_id=2&cat_id=5">Other category</a></section>
        <a href="?page=2&cat_id=4">Next</a>'''
        rows, next_page = parse_listing(html, 1)
        self.assertEqual([r['vid_id'] for r in rows], [9147])
        self.assertEqual(rows[0]['title'], 'The BFG')
        self.assertEqual(next_page, 2)

    def test_last_page_without_next_stops(self):
        rows, next_page = parse_listing('<section class="section background-white"></section><a href="?page=71&cat_id=4">Prev</a>', 72)
        self.assertEqual(rows, [])
        self.assertIsNone(next_page)

    def test_missing_grid_is_not_end_of_catalog(self):
        with self.assertRaises(ValueError):
            parse_listing('<html>Temporary error</html>', 1)

    def test_exact_download_filename_not_guessed(self):
        url = extract_download('<a href="https://mobifliks.info/downloadmp4.php?file=luganda/The%20BFG%20by%20Vj%20Junior%20-%20Mobifliks.com.mp4">Download</a>')
        self.assertEqual(url, 'https://mobifliks.info/downloadmp4.php?file=luganda/The%20BFG%20by%20Vj%20Junior%20-%20Mobifliks.com.mp4')

    def test_merge_preserves_existing_and_distinct_parts(self):
        existing = [{'title': 'Old', 'year': 2001, 'vj': 'VJ Emmy', 'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/Old.mp4'}]
        row = {'title': 'New', 'year': 2026, 'vj': 'VJ Junior', 'status': 'resolved', 'validation': {'verified': True}, 'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/New%20Part1.mp4'}
        part = row | {'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/New%20Part2.mp4'}
        merged, count = merge_catalog(existing, [row, dict(row), part, row | {'status': 'no_download_link'}])
        self.assertEqual(count, 2)
        self.assertEqual(merged[0], existing[0])
        self.assertEqual(len(merged), 3)

    def test_player_only_exact_link(self):
        html = '''<script>player({file: "https://mobifliks.info/downloadmp4.php?file=luganda/Exact%20Title.mp4"})</script>'''
        self.assertEqual(extract_download(html), 'https://mobifliks.info/downloadmp4.php?file=luganda/Exact%20Title.mp4')

    def test_unsafe_or_non_luganda_links_rejected(self):
        for link in ['https://evil.example/downloadmp4.php?file=luganda/Test.mp4',
                     'https://mobifliks.info/downloadmp4.php?file=luganda/../Test.mp4',
                     'https://mobifliks.info/downloadmp4.php?file=english/Test.mp4',
                     'https://mobifliks.info/downloadmp4.php?file=luganda/Test.html']:
            self.assertIsNone(extract_download(f'<a href="{link}">Download</a>'))

    def test_canonical_deduplication_preserves_original_thumbnail(self):
        old = {'title': 'The BFG', 'year': 2016, 'vj': 'VJ Junior', 'thumbnail': 'original.jpg',
               'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/Original.mp4'}
        new = old | {'title': 'The B.F.G.', 'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/Renamed.mp4',
                     'status': 'resolved', 'validation': {'verified': True}}
        merged, count = merge_catalog([old], [new])
        self.assertEqual(merged, [old])
        self.assertEqual(count, 0)
        self.assertEqual(new['merge_status'], 'existing_title_year_vj')

    def test_new_entries_have_null_thumbnail_and_distinct_vjs(self):
        row = {'title': 'The BFG', 'year': 2016, 'vj': 'VJ Junior', 'status': 'resolved',
               'validation': {'verified': True}, 'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/Junior.mp4'}
        merged, count = merge_catalog([], [row, row | {'vj': 'VJ Emmy', 'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/Emmy.mp4'}])
        self.assertEqual(count, 2)
        self.assertTrue(all(item['thumbnail'] is None for item in merged))

    def test_unverified_stream_never_merged(self):
        row = {'title': 'The BFG', 'year': 2016, 'vj': 'VJ Junior', 'status': 'resolved',
               'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/Unverified.mp4'}
        self.assertEqual(merge_catalog([], [row]), ([], 0))

    def test_decoded_stream_filename_deduplicated(self):
        old = {'title': 'The BFG', 'year': 2016, 'vj': 'VJ Junior',
               'href': 'https://mobifliks.info/downloadmp4.php?file=luganda/The%20BFG.mp4'}
        row = old | {'href': old['href'].replace('%20', '+'), 'status': 'resolved', 'validation': {'verified': True}}
        self.assertEqual(merge_catalog([old], [row]), ([old], 0))
        self.assertEqual(row['merge_status'], 'existing_stream')

    @patch('import_mobifliks_luganda.requests.head')
    @patch('import_mobifliks_luganda.requests.get')
    def test_verify_mp4_bytes_not_http_success_alone(self, get, head):
        metadata = Mock(status_code=200, headers={'Content-Type': 'video/mp4', 'Content-Length': '20000000'})
        metadata.__enter__ = Mock(return_value=metadata)
        metadata.__exit__ = Mock(return_value=False)
        head.return_value = metadata
        response = Mock(status_code=206)
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        get.return_value = response
        href = 'https://mobifliks.info/downloadmp4.php?file=luganda/The%20BFG.mp4'
        response.iter_content.return_value = iter([b'\x00\x00\x00\x20ftypisom'])
        self.assertTrue(validate_stream(href)['verified'])
        response.iter_content.return_value = iter([b'<html>Payment required</html>'])
        self.assertFalse(validate_stream(href)['verified'])
        self.assertEqual(get.call_args.kwargs['headers'], {'Range': 'bytes=0-4095'})

    def check_head_rejection(self, status, mime, size):
        response = Mock(status_code=status, headers={'Content-Type': mime, 'Content-Length': str(size)})
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        with patch('import_mobifliks_luganda.requests.head', return_value=response), patch('import_mobifliks_luganda.requests.get') as get:
            result = validate_stream('https://mobifliks.info/downloadmp4.php?file=luganda/Test.mp4')
            self.assertFalse(result['verified'])
            get.assert_not_called()

    def test_head_requires_200(self):
        self.check_head_rejection(403, 'video/mp4', 20000000)

    def test_head_requires_video_mp4_mime(self):
        self.check_head_rejection(200, 'text/html', 20000000)

    @patch('import_mobifliks_luganda.requests.head')
    @patch('import_mobifliks_luganda.requests.get')
    def test_octet_stream_accepted_only_with_mp4_bytes(self, get, head):
        metadata = Mock(status_code=200, headers={'Content-Type': 'application/octet-stream', 'Content-Length': '430884818'})
        metadata.__enter__ = Mock(return_value=metadata)
        metadata.__exit__ = Mock(return_value=False)
        head.return_value = metadata
        response = Mock(status_code=206)
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        get.return_value = response
        href = 'https://mobifliks.info/downloadmp4.php?file=luganda/Insidious.mp4'
        response.iter_content.return_value = iter([b'\x00\x00\x00\x20ftypisom'])
        self.assertTrue(validate_stream(href)['verified'])
        response.iter_content.return_value = iter([b'<html>error</html>'])
        self.assertFalse(validate_stream(href)['verified'])

    def test_export_keeps_unverified_links_separate_from_merge(self):
        href = 'https://mobifliks.info/downloadmp4.php?file=luganda/The%20BFG.mp4'
        row = {'vid_id': 9147, 'title': 'The BFG', 'year': 2016, 'vj': 'VJ Junior',
               'href': href, 'status': 'stream_unverified',
               'validation': {'verified': False, 'mime': 'application/octet-stream'},
               'private_transaction': 'must-not-export'}
        exported = download_export([row, {'vid_id': 96, 'status': 'no_download_link'}])
        self.assertEqual(exported[0]['href'], href)
        self.assertFalse(exported[0]['validation']['verified'])
        self.assertNotIn('private_transaction', exported[0])
        self.assertIsNone(exported[1]['href'])
        self.assertEqual(merge_catalog([], [row]), ([], 0))

    def test_head_requires_more_than_ten_megabytes(self):
        self.check_head_rejection(200, 'video/mp4', 10 * 1024 * 1024)

    def test_head_rejects_missing_size(self):
        self.check_head_rejection(200, 'video/mp4', '')


if __name__ == '__main__':
    unittest.main()