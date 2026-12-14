"""Sharebility placement, validation, and non-destructive rollout rules."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('sharebility', ROOT / 'scripts/integrate-sharebility.py')
sharebility = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sharebility)


class SharebilityIntegrationTests(unittest.TestCase):
    def test_exact_provider_scope_and_supported_links(self):
        report = sharebility.build_report(ROOT / 'src/data/new-documents')
        self.assertEqual(report['total'], 5872)
        self.assertEqual(report['integratedTotal'], 5863)
        self.assertEqual(report['reviewTotal'], 9)
        self.assertTrue(all(sharebility.supported_url(row['url']) for row in report['documents']))
        for url in ['https://evil.test/paper.pdf', 'https://sharebility.net/download/test/?wpdmdl=bad',
                    'https://user@sharebility.b-cdn.net/test.pdf', 'http://sharebility.b-cdn.net/test.pdf']:
            self.assertFalse(sharebility.supported_url(url))

    def test_multiclass_and_conflicting_titles_are_mixed(self):
        for title in ['P4 AND P5 MATHEMATICS', 'S4 MATHEMATICS', 'PRIMARY FIVE MATHEMATICS',
                      'PRIMARY ONE TO SEVEN COMPUTER NOTES']:
            row = sharebility.classify('p4-past-papers', {'title': title, 'description': 'Primary Four — Mathematics', 'pdfUrl': 'https://sharebility.b-cdn.net/test.pdf'})
            self.assertIsNone(row['subject'])
            routes = set(json.loads((ROOT / 'src/data/legacy/manifest.json').read_text()))
            self.assertEqual(sharebility.generator.placement(row, routes, preserve_pilot=False)[0], 'more/p4-past-papers')

    def test_unknown_type_preserves_source_hub(self):
        row = sharebility.classify('top', {'title': 'TOP CLASS ENGLISH SCHEME OF WORK', 'pdfUrl': 'https://sharebility.b-cdn.net/test.pdf'})
        self.assertEqual(sharebility.generator.placement(row, set(), preserve_pilot=False), ['more/top'])

    def test_repeatable_overlay_preserves_all_sources_and_google(self):
        sources = list((ROOT / 'src/data/new-documents').glob('*.json'))
        google = [path for path in (ROOT / 'src/data/integrated-documents').glob('*.json') if not path.name.startswith('sharebility-')]
        before = {p: p.read_bytes() for p in sources + google}
        report = sharebility.build_report(ROOT / 'src/data/new-documents')
        with tempfile.TemporaryDirectory() as folder:
            audit = Path(folder) / 'audit.json'
            audit.write_text(json.dumps(report))
            output = Path(folder) / 'out'
            groups = sharebility.generator.generate(audit, output, prefix='sharebility-', preserve_pilot=False)
            self.assertEqual(sum(map(len, groups.values())), 5863)
            emitted = {p.name: p.read_bytes() for p in output.glob('*.json')}
            sharebility.generator.generate(audit, output, prefix='sharebility-', preserve_pilot=False)
            self.assertEqual(emitted, {p.name: p.read_bytes() for p in output.glob('*.json')})
            self.assertTrue(all(name.startswith('sharebility-') for name in emitted))
            items = {(p.stem, i['pdfUrl']): i for p in sources if p.stem != 'index' for i in json.loads(p.read_text())}
            by_url = {row['url']: items[(row['category'], row['url'])] for row in report['documents']}
            for entries in groups.values():
                for entry in entries:
                    self.assertEqual(entry['item'], by_url[entry['item']['pdfUrl']])
        self.assertEqual(before, {p: p.read_bytes() for p in sources + google})


if __name__ == '__main__':
    unittest.main()