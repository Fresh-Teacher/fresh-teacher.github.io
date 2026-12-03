import unittest
from enrich_mobifliks import parse_metadata, merge_baseline, match_source, needs_baseline
from enrich_tmdb import select_match, upgrades, merge_upgrade, known_match, needs_upgrade
from metadata_common import title_key, enrichment_summary


class MetadataEnrichmentTest(unittest.TestCase):
    def setUp(self):
        self.entry = {'title': 'A Social Contract', 'year': 2024, 'vj': 'VJ Junior', 'href': 'unchanged.mp4'}

    def test_parses_mobifliks_baseline(self):
        html = '''<img src="logo.png"><img class="margin-bottom" alt="A Social Contract"
          src="/scripts/timthumb2.php?src=/admin/thumbs/social.jpg&amp;w=100">
          <p><b>The Plot:</b> A Fourth of July dinner turns deadly.</p>
          <p><b>Stars:</b> Sean Astin, Domenica Cameron-Scorsese, Craig Parker</p>
          <p><b>Director:</b> Jason Mac</p><p><b>Genre:</b> Thriller, Drama</p>'''
        data = parse_metadata(html)
        self.assertEqual(data['overview'], 'A Fourth of July dinner turns deadly.')
        self.assertEqual(data['director'], 'Jason Mac')
        self.assertEqual(data['cast'][0], {'name': 'Sean Astin', 'profile': None})
        self.assertEqual(data['genres'], ['Thriller', 'Drama'])
        self.assertEqual(data['genreIds'], [18, 53])
        self.assertEqual(data['thumbnail'], 'https://www.mobifliks.com/admin/thumbs/social.jpg')

    def test_missing_fields_never_erase_good_baseline(self):
        baseline = self.entry | {'overview': 'Source plot', 'cast': [{'name': 'Sean Astin', 'profile': None}], 'genres': ['Thriller']}
        self.assertEqual(merge_baseline(baseline, {}), baseline)
        self.assertEqual(merge_upgrade(baseline, {}), baseline)

    def test_missing_only_preserves_existing_fields_and_fills_gaps(self):
        baseline = self.entry | {'overview': 'Existing plot', 'thumbnail': 'existing.jpg'}
        result = merge_baseline(baseline, {'overview': 'New plot', 'thumbnail': 'new.jpg',
                                          'director': 'Jason Mac', 'href': 'wrong.mp4',
                                          'title': 'Wrong title', 'year': 1980, 'vj': 'VJ Emmy'}, True)
        self.assertEqual(result['overview'], 'Existing plot')
        self.assertEqual(result['thumbnail'], 'existing.jpg')
        self.assertEqual(result['director'], 'Jason Mac')
        for field in ('href', 'title', 'year', 'vj'):
            self.assertEqual(result[field], self.entry[field])
        self.assertTrue(needs_baseline(result))
        self.assertFalse(needs_baseline(result | {'cast': [{'name': 'Sean Astin'}], 'genres': ['Drama']}))

    def test_rejects_source_release_from_a_different_vj(self):
        row = self.entry | {'vid_id': 1, 'category_id': 4, 'vj': 'VJ Emmy'}
        self.assertIsNone(match_source(self.entry, [row]))

    def test_gap_upgrade_preserves_identity_artwork_and_existing_actor_photos(self):
        baseline = self.entry | {'poster': '/saved.jpg', 'rating': 6.1,
                                'cast': [{'name': 'Sean Astin', 'profile': '/saved-actor.jpg'}]}
        result = merge_upgrade(baseline, {'poster': '/new.jpg', 'rating': 7.0, 'backdrop': '/new-backdrop.jpg',
                                         'href': 'wrong.mp4', 'title': 'Wrong', 'year': 1980, 'vj': 'Other',
                                         'cast': [{'name': 'Sean Astin', 'profile': '/new-actor.jpg', 'character': 'Father'}]}, True)
        self.assertEqual(result['poster'], '/saved.jpg')
        self.assertEqual(result['rating'], 6.1)
        self.assertEqual(result['backdrop'], '/new-backdrop.jpg')
        self.assertEqual(result['cast'][0]['profile'], '/saved-actor.jpg')
        self.assertEqual(result['cast'][0]['character'], 'Father')
        for field in ('href', 'title', 'year', 'vj'):
            self.assertEqual(result[field], self.entry[field])
        self.assertTrue(needs_upgrade(result))

    def test_conflicting_saved_tmdb_ids_require_review(self):
        with self.assertRaises(ValueError):
            known_match([self.entry | {'tmdbId': 1}, self.entry | {'tmdbId': 2}])
        self.assertEqual(known_match([self.entry | {'tmdbId': 1}], override=2), 2)
        self.assertEqual(known_match([self.entry | {'tmdbId': 1}, self.entry]), 1)

    def test_report_counts_real_additions_without_claiming_complete_coverage(self):
        updated = self.entry | {'poster': '/poster.jpg', 'cast': [{'name': 'Sean Astin', 'profile': '/actor.jpg'}]}
        report = enrichment_summary([self.entry], [updated])
        self.assertEqual(report['changed_releases'], 1)
        self.assertEqual(report['added']['poster'], 1)
        self.assertEqual(report['actor_photos_added'], 1)
        self.assertEqual(report['remaining_missing']['overview'], 1)
        self.assertTrue(report['release_identities_and_streams_preserved'])

    def test_report_rejects_changed_release_identity_or_streams(self):
        for field, value in [('title', 'Wrong'), ('year', 1980), ('vj', 'VJ Emmy'), ('href', 'other.mp4')]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                enrichment_summary([self.entry], [self.entry | {field: value}])
        with self.assertRaises(ValueError):
            enrichment_summary([self.entry], [])

    def test_tmdb_upgrades_preserve_baseline_plot_names_and_identity(self):
        baseline = self.entry | {'overview': 'Source plot', 'director': 'Jason Mac', 'genres': ['Thriller'],
                                'cast': [{'name': 'Sean Astin', 'profile': None}, {'name': 'Local Star', 'profile': None}]}
        data = {'tmdbId': 123456, 'overview': 'Remote plot', 'director': 'Other', 'genres': ['Drama'],
                'cast': [{'name': 'Sean Astin', 'profile': '/sean.jpg', 'character': 'Father'}], 'backdrop': '/hd.jpg', 'rating': 6.1}
        result = merge_upgrade(baseline, data)
        for field in ('title', 'year', 'vj', 'href', 'overview', 'director', 'genres'):
            self.assertEqual(result[field], baseline[field])
        self.assertEqual(result['cast'][0]['profile'], '/sean.jpg')
        self.assertIsNone(result['cast'][1]['profile'])
        self.assertEqual(result['backdrop'], '/hd.jpg')

    def test_rejects_unrelated_or_ambiguous_tmdb_titles(self):
        wrong = {'id': 1, 'title': 'A Different Contract', 'release_date': '2024-01-01'}
        right = {'id': 2, 'title': 'A Social Contract', 'release_date': '2024-01-01'}
        self.assertIsNone(select_match(self.entry, [wrong]))
        self.assertEqual(select_match(self.entry, [wrong, right])['id'], 2)
        self.assertIsNone(select_match(self.entry, [right, right | {'id': 3}]))
        self.assertIsNone(select_match(self.entry, [right | {'release_date': '1980-01-01'}]))

    def test_deduplicates_vj_releases_by_title_year(self):
        self.assertEqual(title_key(self.entry), title_key(self.entry | {'vj': 'VJ Emmy'}))
        self.assertNotEqual(title_key(self.entry), title_key(self.entry | {'year': 1980}))

    def test_source_matching_partitions_original_language_and_vj(self):
        row = self.entry | {'vid_id': 1, 'category_id': 4}
        original = row | {'vid_id': 2, 'category_id': 2, 'vj': ''}
        self.assertEqual(match_source(self.entry, [row, original])['vid_id'], 1)
        self.assertEqual(match_source(self.entry, [row, original], original=True)['vid_id'], 2)
        self.assertIsNone(match_source(self.entry, [row, row | {'vid_id': 3}]))

    def test_cast_limit_compact_paths_runtime_votes_and_official_trailer(self):
        detail = {'id': 123456, 'poster_path': '/poster.jpg', 'backdrop_path': '/backdrop.jpg', 'runtime': 98,
                  'vote_average': 6.1, 'vote_count': 123, 'credits': {'cast': [{'name': str(i)} for i in range(12)]},
                  'videos': {'results': [{'site': 'YouTube', 'type': 'Trailer', 'key': 'unofficial'},
                                        {'site': 'YouTube', 'type': 'Trailer', 'key': 'official', 'official': True}]}}
        data = upgrades(detail)
        self.assertEqual(len(data['cast']), 5)
        self.assertEqual(data['runtime'], '1h 38m')
        self.assertEqual(data['rating'], 6.1)
        self.assertEqual(data['voteCount'], 123)
        self.assertEqual(data['trailerKey'], 'official')
        self.assertEqual(data['poster'], '/poster.jpg')


if __name__ == '__main__':
    unittest.main()