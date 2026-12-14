"""Asbat URL scope, conservative curriculum placement, and source preservation."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('asbat', ROOT / 'scripts/integrate-asbat.py')
asbat = importlib.util.module_from_spec(spec)
spec.loader.exec_module(asbat)


class AsbatIntegrationTests(unittest.TestCase):
    def test_exact_provider_scope_and_supported_files(self):
        report = asbat.build_report(ROOT / 'src/data/new-documents')
        self.assertEqual(report['total'], 24778)
        self.assertEqual(report['integratedTotal'], 24778)
        self.assertEqual(report['reviewTotal'], 0)
        self.assertTrue(all(asbat.supported_url(row['url']) for row in report['documents']))
        for ext in ['pdf', 'doc', 'docx', 'pptx', 'zip', 'rar']:
            self.assertTrue(asbat.supported_url(f'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=notes.{ext}'))
        for url in ['https://evil.test/api/cloudflare/view?key=notes.pdf',
                    'https://asbatdigitallibrary.org.evil.test/api/cloudflare/view?key=notes.pdf',
                    'http://asbatdigitallibrary.org/api/cloudflare/view?key=notes.pdf',
                    'https://user@asbatdigitallibrary.org/api/cloudflare/view?key=notes.pdf',
                    'https://asbatdigitallibrary.org:444/api/cloudflare/view?key=notes.pdf',
                    'https://asbatdigitallibrary.org/admin?key=notes.pdf',
                    'https://asbatdigitallibrary.org/api/cloudflare/view?key=notes.exe',
                    'https://asbatdigitallibrary.org/api/cloudflare/view?key=notes.pdf&key=other.pdf']:
            self.assertFalse(asbat.supported_url(url), url)

    def test_conflicting_classes_and_mixed_subjects_keep_mixed_shelf(self):
        for title, description in [('P4 AND P5 MATHEMATICS', 'Primary Four — Mathematics'),
                                   ('PRIMARY FIVE MATHEMATICS', 'Primary Four — Mathematics'),
                                   ('P4 MATHEMATICS', 'Primary Four — All Subjects')]:
            row = asbat.classify('p4-past-papers', {'title': title, 'description': description,
                                 'pdfUrl': 'https://asbatdigitallibrary.org/api/cloudflare/view?key=test.pdf'})
            self.assertIsNone(row['subject'])
            self.assertEqual(asbat.generator.placement(row, set(), preserve_pilot=False)[0], 'more/p4-past-papers')

    def test_subject_and_general_destinations(self):
        item = {'title': 'P5 MATHEMATICS', 'description': 'Primary Five — Mathematics',
                'pdfUrl': 'https://asbatdigitallibrary.org/api/cloudflare/view?key=test.pdf'}
        routes = {'PrimaryFiveMTCPastPapers.html'}
        self.assertEqual(asbat.generator.placement(asbat.classify('p5-past-papers', item), routes, False)[0], 'PrimaryFiveMTCPastPapers.html')
        for category, destination in [('tertiary', 'more/tertiary'), ('other', 'more/general'), ('top', 'more/top')]:
            self.assertEqual(asbat.generator.placement(asbat.classify(category, item), routes, False)[0], destination)

    def test_repeatable_generation_preserves_sources_and_other_providers(self):
        sources = list((ROOT / 'src/data/new-documents').glob('*.json'))
        others = [p for p in (ROOT / 'src/data/integrated-documents').glob('*.json') if not p.name.startswith('asbat-')]
        def hashes():
            return {p: hashlib.sha256(p.read_bytes()).hexdigest() for p in sources + others}
        before = hashes()
        report = asbat.build_report(ROOT / 'src/data/new-documents')
        with tempfile.TemporaryDirectory() as folder:
            audit = Path(folder) / 'audit.json'
            audit.write_text(json.dumps(report))
            output = Path(folder) / 'out'
            groups = asbat.generator.generate(audit, output, prefix='asbat-', preserve_pilot=False)
            self.assertEqual(sum(map(len, groups.values())), 24778)
            emitted = {p.name: p.read_bytes() for p in output.glob('*.json')}
            self.assertEqual(len(emitted), 17)
            asbat.generator.generate(audit, output, prefix='asbat-', preserve_pilot=False)
            self.assertEqual(emitted, {p.name: p.read_bytes() for p in output.glob('*.json')})
            self.assertEqual(emitted, {p.name: p.read_bytes() for p in (ROOT / 'src/data/integrated-documents').glob('asbat-*.json')})
            items = {(p.stem, i['pdfUrl']): i for p in sources if p.stem != 'index' for i in json.loads(p.read_text())}
            originals = {row['url']: items[(row['category'], row['url'])] for row in report['documents']}
            for entries in groups.values():
                for entry in entries:
                    self.assertEqual(entry['item'], originals[entry['item']['pdfUrl']])
        self.assertEqual(before, hashes())


if __name__ == '__main__':
    unittest.main()