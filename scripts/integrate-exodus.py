#!/usr/bin/env python3
"""Build a bounded Exodus overlay from a verified export, preserving all other catalogs."""
import argparse
import importlib.util
import json
from pathlib import Path
import re
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('class_placement', ROOT / 'scripts/build-class-integrations.py')
placement = importlib.util.module_from_spec(spec)
spec.loader.exec_module(placement)


def classify(row):
    title = row['title']
    grades = {f'{letter.upper()}{number}' for letter, number in re.findall(r'\b([PS])\s*\.?\s*([1-7])\b', title, re.I)}
    words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven']
    for level, letter in [('senior', 'S'), ('primary', 'P')]:
        for i, word in enumerate(words, 1):
            if re.search(rf'\b{level}\s+{word}\b', title, re.I):
                grades.add(f'{letter}{i}')
    nursery = next((name for name, pattern in [('Baby Class', 'baby'), ('Middle Class', 'middle|mddle'), ('Top Class', 'top')] if re.search(rf'\b(?:{pattern})[ -]*class\b', title, re.I)), None)
    name = next(iter(grades)) if len(grades) == 1 else nursery if not grades else None
    if name not in placement.PREFIXES:
        name = None
    text = title.lower()
    kind = 'Holiday Packages' if 'holiday' in text or 'package' in text else 'Lesson Notes' if re.search(r'\b(notes?|teacher.?s? guides?|syllab(?:us|i))\b', text) else 'Past Papers' if re.search(r'\b(bot|eot|end of|mock|paper|exam|beginning|begining|mid)\b', text) else None
    category = row.get('category', '').lower().replace('-', '')
    level = 'A-Level' if 'alevel' in category or re.search(r'\b(a[ -]level|uace)\b', text) else 'O-Level' if 'olevel' in category or re.search(r'\b(o[ -]level|uce)\b', text) else 'General Resources'
    fallback = 'alevel-general' if level == 'A-Level' else 'olevel-general' if level == 'O-Level' else 'general'
    subject = row.get('subject') or None
    return {'title': title, 'class': name, 'resourceType': kind, 'subject': subject, 'proposedFallbackRoute': f'more/{fallback}', 'level': level}


def build(data):
    routes = set(json.loads((ROOT / 'src/data/legacy/manifest.json').read_text())) | set(json.loads((ROOT / 'src/data/resource-manifest.json').read_text()))
    repositories = set(json.loads((ROOT / 'src/data/catalog/repositories.json').read_text())['repositories']) | {'general', 'olevel-general', 'alevel-general'}
    entries = []
    seen = set()
    for source in data['resources']:
        if not source['verified_pdf'] or source['http_status'] not in (200, 206):
            raise ValueError('Unverified source: ' + source['title'])
        url = source['download_url']
        parsed = urlsplit(url)
        query = parse_qs(parsed.query)
        fid = source['file_id']
        if parsed.scheme != 'https' or parsed.netloc != 'exoduspublishers.org' or parsed.path != '/view_resource.php' or parsed.fragment or query != {'id': [fid], 'download': ['true']} or not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_. -]*\.pdf', fid, re.I) or '..' in fid:
            raise ValueError('Unsafe download URL')
        if url in seen:
            raise ValueError('Duplicate source')
        seen.add(url)
        row = classify(source)
        paths = placement.placement(row, routes, preserve_pilot=False)
        if any(path not in routes and not (path.startswith('more/') and path[5:] in repositories) for path in paths):
            raise ValueError('Unknown destination: ' + str(paths))
        description = ' — '.join(part for part in ['Exodus Publishers', source.get('description'), source.get('subject'), source.get('year')] if part)
        item = {'title': source['title'], 'description': description, 'price': '', 'pdfUrl': url, 'format': 'pdf', 'libraryBatch': 2}
        entries.append({'item': item, 'path': paths[0], 'paths': paths, 'class': row['class'] or row['level'], 'resourceType': row['resourceType'], 'subject': row['subject']})
    if len(entries) != data['total_unique_resources']:
        raise ValueError('Inventory count mismatch')
    return entries


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('catalog', type=Path)
    parser.add_argument('--output', type=Path, default=ROOT / 'src/data/integrated-documents/exodus.json')
    args = parser.parse_args()
    entries = build(json.loads(args.catalog.read_text()))
    args.output.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n')
    print(f'Integrated {len(entries)} verified Exodus PDFs')