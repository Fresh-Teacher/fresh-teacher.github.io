"""Batch source matching, URL safety, conservative placement, and repeatability."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('batch', ROOT / 'scripts/integrate-remaining-beta.py')
batch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(batch)


class RemainingBetaIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reports = batch.build_reports(ROOT / 'src/data/new-documents')

    def test_actual_provider_counts_and_rejected_records(self):
        counts = {'tutorview': 11615, 'exoticnotes': 5583, 'teacherac': 3748, 'mukalele': 3684}
        for name, count in counts.items():
            report = self.reports[name]
            self.assertEqual(report['integratedTotal'], count)
            self.assertEqual(report['reviewTotal'], 3 if name == 'tutorview' else 0)
            self.assertTrue(all(batch.supported_url(name, row['url']) for row in report['documents']))
        for row in self.reports['tutorview']['review']:
            self.assertIn('##', row['item']['pdfUrl'])
            self.assertFalse(batch.supported_url('tutorview', row['item']['pdfUrl']))

    def test_provider_url_scope_rejects_unsafe_targets(self):
        for name, report in self.reports.items():
            url = report['documents'][0]['url']
            host = next(iter(batch.PROVIDERS[name]))
            for unsafe in [url.replace('https:', 'http:'), url + '#fragment',
                           url.replace('https://', 'https://user@'),
                           f'https://{host}.evil.test/file.pdf',
                           f'https://{host}:444/file.pdf']:
                self.assertFalse(batch.supported_url(name, unsafe), unsafe)
        base = 'https://api.tutorview.net/api/v1/main/r2_file?file='
        for value in ['notes.exe', '../notes.pdf', 'notes.pdf&file=other.pdf']:
            self.assertFalse(batch.supported_url('tutorview', base + value))

    def test_ambiguous_classes_preserve_general_and_mixed_placement(self):
        item = {'title': 'P4 AND P5 MATHEMATICS', 'description': 'Primary Four — All Subjects',
                'pdfUrl': self.reports['tutorview']['documents'][0]['url']}
        row = batch.rules.classify('p4-past-papers', item)
        self.assertIsNone(row['subject'])
        self.assertEqual(batch.rules.generator.placement(row, set(), False)[0], 'more/p4-past-papers')
        row = batch.rules.classify('primary-general', item)
        self.assertEqual(batch.rules.generator.placement(row, set(), False)[0], 'more/primary-general')

    def test_repeatable_batch_matches_committed_overlays_and_preserves_catalogs(self):
        protected = list((ROOT / 'src/data/new-documents').glob('*.json')) + list((ROOT / 'src/data/integrated-documents').glob('*.json'))
        before = {p: hashlib.sha256(p.read_bytes()).hexdigest() for p in protected}
        with tempfile.TemporaryDirectory() as folder:
            output, audit = Path(folder) / 'output', Path(folder) / 'audit'
            batch.generate_batch(self.reports, output, audit)
            emitted = {p.name: p.read_bytes() for p in output.glob('*.json')}
            self.assertEqual(len(emitted), 38)
            self.assertEqual(sum(len(json.loads(data)) for data in emitted.values()), 24630)
            for name, data in emitted.items():
                self.assertEqual(data, (ROOT / 'src/data/integrated-documents' / name).read_bytes())
            batch.generate_batch(self.reports, output, audit)
            self.assertEqual(emitted, {p.name: p.read_bytes() for p in output.glob('*.json')})
        self.assertEqual(before, {p: hashlib.sha256(p.read_bytes()).hexdigest() for p in protected})

    def test_invalid_late_provider_aborts_without_partial_writes(self):
        reports = json.loads(json.dumps(self.reports))
        reports['mukalele']['documents'][0]['title'] = 'Not the source title'
        with tempfile.TemporaryDirectory() as folder:
            output, audit = Path(folder) / 'output', Path(folder) / 'audit'
            with self.assertRaisesRegex(ValueError, 'Audit does not match source'):
                batch.generate_batch(reports, output, audit)
            self.assertFalse(output.exists())
            self.assertFalse(audit.exists())


if __name__ == '__main__':
    unittest.main()
