import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('recovery', Path(__file__).resolve().parents[2] / 'scripts/prepare_library_pages.py')
if spec is None or spec.loader is None:
    raise RuntimeError('Recovery script unavailable')
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)


class RecoveryTests(unittest.TestCase):
    def fixture(self, root, documents):
        source = root / 'source'
        output = root / 'output'
        output.mkdir()
        (source / 'src/data/seo').mkdir(parents=True)
        (source / 'src/data/legacy').mkdir()
        (source / 'src/data/seo/document-paths.json').write_text(json.dumps(documents))
        (source / 'src/data/resource-manifest.json').write_text(json.dumps({'SeniorFiveBiologyPastPapers.html': {}}))
        (source / 'src/data/legacy/manifest.json').write_text('{}')
        (output / 'SeniorFiveBiologyPastPapers.html').write_text('Biology resources')
        return source, output

    def test_missing_document_html_refuses_deployment(self):
        with tempfile.TemporaryDirectory() as directory:
            source, output = self.fixture(Path(directory), ['/doc/0123456789abcdef-document'])
            with self.assertRaisesRegex(ValueError, 'Missing recovery document page'):
                recovery.prepare_recovery(output, source)

    def test_exports_real_document_and_legacy_alias_without_touching_pdf(self):
        with tempfile.TemporaryDirectory() as directory:
            source, output = self.fixture(Path(directory), ['/doc/0123456789abcdef-document'])
            (output / 'doc/0123456789abcdef-document').mkdir(parents=True)
            (output / 'doc/0123456789abcdef-document/index.html').write_text('Document content')
            (output / 'original.pdf').write_bytes(b'%PDF-original')
            recovery.prepare_recovery(output, source)
            self.assertTrue((output / 'Pdflip/SeniorFiveBiologyPastPapers.html').is_file())
            self.assertEqual((output / 'original.pdf').read_bytes(), b'%PDF-original')
            self.assertFalse((output / 'Pdflip/missing.html').exists())

    def test_does_not_replace_existing_legacy_file(self):
        with tempfile.TemporaryDirectory() as directory:
            source, output = self.fixture(Path(directory), [])
            (output / 'Pdflip').mkdir()
            (output / 'Pdflip/SeniorFiveBiologyPastPapers.html').write_text('existing')
            with self.assertRaisesRegex(ValueError, 'Refusing to replace'):
                recovery.prepare_recovery(output, source)

    def test_rejects_document_paths_outside_output(self):
        with tempfile.TemporaryDirectory() as directory:
            source, output = self.fixture(Path(directory), ['/doc/../../escape'])
            with self.assertRaises(ValueError):
                recovery.prepare_recovery(output, source)


if __name__ == '__main__':
    unittest.main()