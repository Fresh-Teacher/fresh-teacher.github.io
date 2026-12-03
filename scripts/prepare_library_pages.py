"""Add exact legacy flipbook aliases to an already validated recovery export."""
from pathlib import Path
import argparse
import html
import json

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://fresh-teacher.github.io'
MAX_OUTPUT_FILES = 30000


def prepare_recovery(output: Path, source: Path = ROOT):
    documents = json.loads((source / 'src/data/seo/document-paths.json').read_text())
    if len(documents) > 12000:
        raise ValueError('Document page cap exceeded')
    for path in documents:
        target = (output / path.lstrip('/') / 'index.html').resolve()
        if not path.startswith('/doc/') or not target.is_relative_to(output.resolve()) or not target.is_file():
            raise ValueError(f'Missing recovery document page: {path}')
    paths = set()
    for name in ('resource-manifest.json', 'legacy/manifest.json'):
        paths.update(json.loads((source / 'src/data' / name).read_text()))
    for path in sorted(paths):
        if not path.endswith('.html') or path == 'index.html' or path.startswith('google'):
            continue
        target = (output / path).resolve()
        if not target.is_relative_to(output.resolve()) or not target.is_file():
            raise ValueError(f'Missing exact legacy destination: {path}')
        alias = output / 'Pdflip' / path
        if alias.exists():
            raise ValueError(f'Refusing to replace an existing file: {alias}')
        alias.parent.mkdir(parents=True, exist_ok=True)
        url = ORIGIN + '/' + path
        escaped = html.escape(url, quote=True)
        alias.write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Resource moved | Fresh Teacher</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="{escaped}"><meta http-equiv="refresh" content="0;url={escaped}"></head><body><a href="{escaped}">Open resource</a></body></html>')
    if sum(path.is_file() for path in output.rglob('*')) > MAX_OUTPUT_FILES:
        raise ValueError('Recovery output file cap exceeded; deployment refused')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=Path('dist/client'))
    args = parser.parse_args()
    prepare_recovery(args.output)