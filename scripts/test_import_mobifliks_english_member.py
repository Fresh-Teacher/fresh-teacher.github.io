import unittest
from import_mobifliks_english_member import normalize_member_link, merge


class MemberEnglishTests(unittest.TestCase):
    def test_accepts_exact_member_mp4(self):
        self.assertEqual(normalize_member_link('https://mobifliks.com/downloadmp4.php?file=72.Hours.2026 - Mobifliks.com.mp4'),
                         'https://mobifliks.com/downloadmp4.php?file=72.Hours.2026%20-%20Mobifliks.com.mp4')

    def test_rejects_other_hosts_and_paths(self):
        self.assertIsNone(normalize_member_link('https://evil.com/downloadmp4.php?file=a.mp4'))
        self.assertIsNone(normalize_member_link('https://mobifliks.com/downloadmp4.php?file=../a.mp4'))
        self.assertIsNone(normalize_member_link('https://mobifliks.com/downloadmp4.php?file=a.html'))

    def test_merge_only_verified_and_dedupes(self):
        row = {'title': 'Pressure', 'year': 2026, 'href': 'https://mobifliks.com/downloadmp4.php?file=p.mp4', 'verified': True}
        merged, added = merge([], [row, dict(row), dict(row, verified=False, href='x')])
        self.assertEqual(added, 1)
        self.assertEqual(merged[0]['title'], 'Pressure')


if __name__ == '__main__':
    unittest.main()
