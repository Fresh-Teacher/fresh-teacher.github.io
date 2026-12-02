import unittest
from bs4 import BeautifulSoup
from recover_mobifliks_series import episodes, season_tabs


class RecoveryTests(unittest.TestCase):
    def test_tab_membership_overrides_wrong_episode_title(self):
        soup = BeautifulSoup('''<a href="series-season.php?season_name=2&cat_id=2314">Season 2</a>
        <a href="downloadepisode2.php?eps_id=52579">Season 1, Episode 7</a>
        <a href="https://mobifliks.info/downloadserie.php?file=luganda/Slow%20Horses/Slow%20Horses%207.mp4&eps_id=52579">DOWNLOAD</a>''', 'lxml')
        self.assertEqual(season_tabs(soup)[0]['label'], 'Season 2')
        found = episodes(soup)
        self.assertEqual(len(found), 1)
        self.assertEqual(found[0]['id'], '52579')
        self.assertIn('Slow+Horses+7.mp4', found[0]['url'])

    def test_rejects_foreign_hosts_and_directory_traversal(self):
        soup = BeautifulSoup('''<a href="https://evil.test/downloadserie.php?file=luganda/x.mp4&eps_id=1">Download</a>
        <a href="https://mobifliks.info/downloadserie.php?file=luganda/../x.mp4&eps_id=2">Download</a>''', 'lxml')
        self.assertTrue(all('url' not in e for e in episodes(soup)))


if __name__ == '__main__':
    unittest.main()