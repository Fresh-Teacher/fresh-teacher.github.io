import importlib.util
from pathlib import Path
import unittest
import json
import tempfile

script = Path(__file__).resolve().parents[2] / 'scripts' / 'export_standalone.py'
spec = importlib.util.spec_from_file_location('standalone_export', script)
if spec is None or spec.loader is None:
    raise RuntimeError('Export script unavailable')
exporter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exporter)


class StandaloneExportTests(unittest.TestCase):
    def test_relative_and_absolute_media_become_local(self):
        path = '/__l5e/assets-v1/123/cover.webp'
        mapping = {path: '/local-media/123/cover.webp'}
        self.assertEqual(exporter.rewrite_media(f'url("{path}")', mapping),
                         'url("/local-media/123/cover.webp")')
        self.assertEqual(exporter.rewrite_media(f'https://example.com{path}', mapping),
                         '/local-media/123/cover.webp')

    def test_missing_media_cannot_silently_ship(self):
        with self.assertRaises(ValueError):
            exporter.rewrite_media('/__l5e/assets-v1/123/missing.png', {})

    def test_documents_are_not_rewritten(self):
        url = 'https://github.com/Fresh-Teacher/Notes/raw/main/notes.pdf'
        self.assertEqual(exporter.rewrite_media(url, {}), url)

    def test_source_export_excludes_credentials_metadata_and_dependencies(self):
        for name in ('.git', '.env', '.env.production', 'node_modules', '.output',
                     '.workspace', 'secret.pem', '.dev.vars', '.import-cache'):
            self.assertTrue(exporter.excluded(name), name)
        self.assertFalse(exporter.excluded('src'))

    def test_external_assets_stay_remote_in_source_exports(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / 'source'
            (source / 'src').mkdir(parents=True)
            (source / 'public').mkdir()
            (source / '.import-cache').mkdir()
            (source / '.import-cache/cache.json').write_text('{}')
            url = 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/123/cover.webp'
            (source / 'src/cover.asset.json').write_text(json.dumps({
                'url': url, 'asset_id': '123', 'original_filename': 'cover.webp', 'size': 5, 'content_type': 'image/webp',
            }))
            destination = Path(directory) / 'export'
            report = exporter.export_project(source, destination, 'https://example.com')
            self.assertEqual(report['total_bytes'], 0)
            self.assertEqual(json.loads((destination / 'src/cover.asset.json').read_text())['url'], url)
            self.assertFalse((destination / 'public/local-media').exists())
            self.assertFalse((destination / '.import-cache').exists())


if __name__ == '__main__':
    unittest.main()