import importlib.util
from pathlib import Path
import tempfile
import unittest
import json

spec = importlib.util.spec_from_file_location('pages', Path(__file__).resolve().parents[2] / 'scripts/prepare_github_pages.py')
if spec is None or spec.loader is None:
    raise RuntimeError('Pages script unavailable')
pages = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pages)


class PagesTests(unittest.TestCase):
    def test_third_party_station_asset_hosts_are_not_lovable_dependencies(self):
        self.assertFalse(pages.has_unresolved_lovable_media('"https://webtv.smashradiott.com/__l5e/assets-v1/123/logo.png"'))

    def test_relative_lovable_media_still_blocks_deployment(self):
        self.assertTrue(pages.has_unresolved_lovable_media('"/__l5e/assets-v1/123/logo.png"'))

    def test_absolute_lovable_media_still_blocks_deployment(self):
        self.assertTrue(pages.has_unresolved_lovable_media('"https://example.lovable.app/__l5e/assets-v1/123/logo.png"'))

    def test_legacy_html_address_is_a_file_not_a_redirect_directory(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            output = root / 'dist'
            for path in ['p1.html', '_shell']:
                (output / path).mkdir(parents=True)
            (output / 'index.html').write_text('<img src="https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/logo.webp">')
            (output / 'ads.txt').write_text('google.com, pub-8782637659456848, DIRECT, f08c47fec0942fa0')
            (output / 'p1.html/index.html').write_text('class resources')
            (output / '_shell/index.html').write_text('app shell')
            (root / 'src/data/legacy').mkdir(parents=True)
            (root / 'src/data/resource-manifest.json').write_text(json.dumps({'p1.html': {}}))
            (root / 'src/data/legacy/manifest.json').write_text('{}')
            (output / 'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://freshteachers.technology/</loc></url><url><loc>https://freshteachers.technology/p1.html</loc></url></urlset>')
            (output / 'robots.txt').write_text('User-agent: Googlebot\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: https://fresh-roots-reading-garden.lovable.app/sitemap.xml\n')
            pages.prepare(output, root)
            self.assertEqual((output / 'p1.html').read_text(), 'class resources')
            self.assertEqual((output / '404.html').read_text(), 'app shell')
            self.assertTrue((output / '.nojekyll').is_file())
            self.assertIn('Sitemap: https://freshteachers.technology/sitemap.xml', (output / 'robots.txt').read_text())
            self.assertIn('User-agent: Googlebot\nAllow: /', (output / 'robots.txt').read_text())

    def test_flat_shell_file_is_accepted(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            output = root / 'dist'
            for path in ['p1.html', 'local-media']:
                (output / path).mkdir(parents=True)
            (output / 'index.html').write_text('homepage')
            (output / 'ads.txt').write_text('google.com, pub-8782637659456848, DIRECT, f08c47fec0942fa0')
            (output / 'p1.html/index.html').write_text('class resources')
            (output / '_shell.html').write_text('app shell')
            (root / 'src/data/legacy').mkdir(parents=True)
            (root / 'src/data/resource-manifest.json').write_text(json.dumps({'p1.html': {}}))
            (root / 'src/data/legacy/manifest.json').write_text('{}')
            (output / 'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://freshteachers.technology/</loc></url><url><loc>https://freshteachers.technology/p1.html</loc></url></urlset>')
            (output / 'robots.txt').write_text('User-agent: *\nAllow: /\n')
            pages.prepare(output, root)
            self.assertEqual((output / '404.html').read_text(), 'app shell')

    def test_sitemap_missing_output_blocks_deployment(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / 'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://freshteachers.technology/doc/missing</loc></url></urlset>')
            with self.assertRaisesRegex(ValueError, 'Missing generated sitemap page'):
                pages.verify_sitemap(output)

    def test_homepage_is_fallback_when_no_separate_shell_is_generated(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            output = root / 'dist'
            (output / 'local-media').mkdir(parents=True)
            homepage = '<html><body>Library<script type="module" src="/assets/client.js"></script></body></html>'
            (output / 'index.html').write_text(homepage)
            (output / 'ads.txt').write_text('publisher')
            (root / 'src/data/legacy').mkdir(parents=True)
            (root / 'src/data/resource-manifest.json').write_text('{}')
            (root / 'src/data/legacy/manifest.json').write_text('{}')
            (output / 'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://freshteachers.technology/</loc></url></urlset>')
            (output / 'robots.txt').write_text('User-agent: *\nAllow: /\n')
            pages.prepare(output, root)
            self.assertEqual((output / '404.html').read_bytes(), (output / 'index.html').read_bytes())
            self.assertTrue((output / '.nojekyll').is_file())

    def test_missing_homepage_still_blocks_deployment(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / '_shell.html').write_text('app shell')
            with self.assertRaisesRegex(ValueError, 'Missing prerendered homepage'):
                pages.prepare(output)

    def test_sitemap_wrong_origin_blocks_deployment(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / 'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://fresh-roots-reading-garden.lovable.app/</loc></url></urlset>')
            with self.assertRaisesRegex(ValueError, 'production origin'):
                pages.verify_sitemap(output)

    def test_sitemap_directory_is_materialized_as_xml(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / 'sitemap.xml').mkdir()
            xml = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://freshteachers.technology/</loc></url></urlset>'
            (output / 'sitemap.xml/index.html').write_text(xml)
            (output / 'index.html').write_text('public homepage')
            (output / 'robots.txt').write_text('User-agent: *\nAllow: /')
            self.assertEqual(pages.verify_sitemap(output), 1)
            self.assertEqual((output / 'sitemap.xml').read_text(), xml)

    def test_unresolved_local_media_blocks_deployment(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / 'index.html').write_text('<img src="/local-media/missing.webp">')
            (output / 'ads.txt').write_text('publisher')
            with self.assertRaisesRegex(ValueError, 'Unresolved local media'):
                pages.prepare(output)