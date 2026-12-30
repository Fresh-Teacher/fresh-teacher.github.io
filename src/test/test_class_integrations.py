"""Single-run curriculum placement and source-preservation regression checks."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('rollout', ROOT / 'scripts/build-class-integrations.py')
rollout = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rollout)


class ClassIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.routes = set(json.loads((ROOT / 'src/data/legacy/manifest.json').read_text()))
        cls.routes |= set(json.loads((ROOT / 'src/data/resource-manifest.json').read_text()))
        cls.report = ROOT / '.lovable/audits/google-classification-20261213/report.json'

    def row(self, name='P5', kind='Past Papers', subject='Mathematics', title='P5 Mathematics'):
        return {'class': name, 'resourceType': kind, 'subject': subject, 'title': title}

    def test_primary_subject(self):
        self.assertEqual(rollout.placement(self.row(), self.routes)[0], 'PrimaryFiveMTCPastPapers.html')

    def test_secondary_subject(self):
        self.assertEqual(rollout.placement(self.row('S2', subject='Chemistry', title='S2 Chemistry'), self.routes)[0], 'SeniorTwoChemistryPastPapers.html')

    def test_secondary_notes(self):
        self.assertEqual(rollout.placement(self.row('S4', 'Lesson Notes', 'Biology', 'S4 Biology'), self.routes)[0], 'SeniorFourBiologyLessonNotes.html')

    def test_composite_and_unsupported_subjects_are_mixed(self):
        for subject in [None, 'Literacy', 'Unmapped Subject']:
            self.assertEqual(rollout.placement(self.row(subject=subject), self.routes)[0], 'more/p5-past-papers')

    def test_conflicting_class_never_gets_subject_shelf(self):
        for title in ['S4 Mathematics', 'P6 Mathematics', 'P5 and P6 Mathematics']:
            self.assertEqual(rollout.placement(self.row(title=title), self.routes)[0], 'more/p5-past-papers')

    def test_unspecified_type_goes_to_class_hub(self):
        self.assertEqual(rollout.placement(self.row(kind=None), self.routes), ['more/p5'])

    def test_packages_and_examinations(self):
        self.assertEqual(rollout.placement(self.row(kind='Holiday Packages'), self.routes)[0], 'more/packages-p5')
        self.assertEqual(rollout.placement(self.row(kind='Examinations'), self.routes), ['more/exams-p5'])

    def test_nursery_is_preserved_in_existing_class_hub(self):
        self.assertEqual(rollout.placement(self.row('Baby Class', None), self.routes), ['more/baby'])

    def test_one_run_all_rows_original_records_repeatable_and_pilot_unchanged(self):
        source_paths = list((ROOT / 'src/data/new-documents').glob('*.json'))
        before = {p: p.read_bytes() for p in source_paths}
        with tempfile.TemporaryDirectory() as output:
            groups = rollout.generate(self.report, output)
            self.assertEqual(sum(map(len, groups.values())), 4402)
            self.assertEqual(len(groups), 17)
            self.assertEqual(groups['p4'], json.loads((ROOT / 'src/data/integrated-documents/p4.json').read_text()))
            emitted = {p.name: p.read_bytes() for p in Path(output).glob('*.json')}
            rollout.generate(self.report, output)
            self.assertEqual(emitted, {p.name: p.read_bytes() for p in Path(output).glob('*.json')})
            categories = {row['category'] for row in json.loads(self.report.read_text())['documents']}
            source_items = {item['pdfUrl']: item for category in categories for item in json.loads((ROOT / f'src/data/new-documents/{category}.json').read_text())}
            for entries in groups.values():
                for entry in entries:
                    self.assertEqual(entry['item'], source_items[entry['item']['pdfUrl']])
        self.assertEqual(before, {p: p.read_bytes() for p in source_paths})

    def test_bad_audit_fails_before_output(self):
        report = json.loads(self.report.read_text())
        report['documents'][0]['title'] = 'Stale title'
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'report.json'
            path.write_text(json.dumps(report))
            output = Path(folder) / 'out'
            with self.assertRaises(ValueError):
                rollout.generate(path, output)
            self.assertFalse(output.exists())


if __name__ == '__main__':
    unittest.main()
