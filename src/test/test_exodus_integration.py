import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('exodus', ROOT / 'scripts/integrate-exodus.py')
exodus = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exodus)


class ExodusPlacementTests(unittest.TestCase):
    def test_exact_class_and_subject(self):
        row = exodus.classify({'title': 'S1 GEOGRAPHY BOT 3 EEB 2026', 'subject': 'Geography', 'category': 'Olevel'})
        self.assertEqual((row['class'], row['subject'], row['resourceType']), ('S1', 'Geography', 'Past Papers'))

    def test_mixed_classes_are_not_assigned_to_one_class(self):
        row = exodus.classify({'title': 'S.5 S.6 Chemistry Notes', 'category': 'Alevel'})
        self.assertIsNone(row['class'])
        self.assertEqual(row['proposedFallbackRoute'], 'more/alevel-general')

    def test_spelled_class_and_holiday_packages(self):
        row = exodus.classify({'title': 'Senior One English HOLIDAY PACKAGE', 'category': 'Olevel'})
        self.assertEqual((row['class'], row['resourceType']), ('S1', 'Holiday Packages'))

    def test_unspecified_class_is_not_inferred_from_year(self):
        row = exodus.classify({'title': 'Geography 2026', 'category': ''})
        self.assertIsNone(row['class'])
        self.assertEqual(row['proposedFallbackRoute'], 'more/general')


if __name__ == '__main__':
    unittest.main()