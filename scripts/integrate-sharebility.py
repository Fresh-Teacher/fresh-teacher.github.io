#!/usr/bin/env python3
"""Audit staged Sharebility records and emit separate, validated static overlays."""
import argparse
from collections import Counter
import hashlib
import importlib.util
import json
from pathlib import Path
import re
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parents[1]
HOSTS = {'sharebility.net', 'www.sharebility.net', 'sharebility.b-cdn.net'}


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / filename)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


classifier = module('google_classifier', 'classify-google-documents.py')
generator = module('class_generator', 'build-class-integrations.py')


def supported_url(url):
    parsed = urlparse(url)
    if parsed.scheme != 'https' or parsed.hostname not in HOSTS or parsed.username or parsed.password or parsed.port:
        return False
    file = bool(re.search(r'\.(?:pdf|docx?|pptx?|xlsx?|ppsx?|odt|ods|odp|rtf|txt|zip|rar|7z|tar|gz|tgz|bz2|xz|zipx)$', parsed.path, re.I))
    if parsed.hostname == 'sharebility.b-cdn.net':
        return file
    return (parsed.path.startswith('/wp-content/uploads/') and file) or bool(
        (parsed.path == '/' or re.fullmatch(r'/download/[^/]+/?', parsed.path)) and
        re.fullmatch(r'\d+', parse_qs(parsed.query).get('wpdmdl', [''])[0]))


def classify(category, item):
    row = classifier.classify(category, item)
    # Source class/type remain authoritative. Contradictory or multi-class titles
    # cannot be placed on a single subject shelf, including spelled-out grades.
    title = classifier.normalized(item['title'])
    grades = {f'{letter.upper()}{number}' for letter, number in re.findall(r'\b([ps])\s*([1-7])\b', title)}
    words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven']
    for level, letter in [('primary', 'P'), ('senior', 'S')]:
        for number, word in enumerate(words, 1):
            if re.search(rf'\b{level}\s+(?:{word}|{number})\b', title):
                grades.add(f'{letter}{number}')
        if re.search(rf'\b{level}\s+(?:one|1)\s+to\s+(?:seven|7)\b', title):
            grades.update(f'{letter}{number}' for number in range(1, 8))
    for name in ['baby', 'middle', 'top']:
        if re.search(rf'\b{name}\s+class\b', title):
            grades.add(name.title() + ' Class')
    if row['class'] and any(grade != row['class'] for grade in grades):
        row['subject'] = None
        row['subjectSource'] = 'fallback'
        row['reason'] = 'Title contains another class or multiple classes; retain mixed source shelf'
        row['placement'] = 'subject_fallback' if row['resourceType'] else 'resource_type_fallback'
        row['destination'] = f"{row['class']} → {row['resourceType'] or 'Mixed Documents'} → Mixed or Unspecified Subjects"
    return row


def build_report(catalog):
    documents = []
    review = []
    digest = hashlib.sha256()
    for path in sorted(Path(catalog).glob('*.json')):
        data = path.read_bytes()
        digest.update(path.name.encode() + b'\0' + data)
        if path.stem == 'index':
            continue
        for item in json.loads(data):
            if urlparse(item.get('pdfUrl', '')).hostname not in HOSTS:
                continue
            if not supported_url(item['pdfUrl']):
                review.append({'category': path.stem, 'item': item, 'reason': 'Unsupported or missing file extension; original source retained, not integrated'})
                continue
            documents.append(classify(path.stem, item))
    if not documents:
        raise ValueError('No staged Sharebility records found')
    return {'provider': 'Sharebility', 'catalogModified': False, 'total': len(documents) + len(review),
            'integratedTotal': len(documents), 'reviewTotal': len(review), 'review': review,
            'catalogSha256': digest.hexdigest(),
            'verification': 'Source matching and route validation only; external availability and permissions are not audited.',
            'classes': dict(sorted(Counter(row['class'] or row['level'] or 'General' for row in documents).items())),
            'placements': dict(sorted(Counter(row['placement'] for row in documents).items())),
            'documents': documents}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report', type=Path, default=ROOT / '.lovable/audits/sharebility-integration/report.json')
    parser.add_argument('--output', type=Path, default=ROOT / 'src/data/integrated-documents')
    args = parser.parse_args()
    protected = [ROOT / 'src/data/new-documents', ROOT / 'src/data/catalog']
    for target in [args.report.resolve(), args.output.resolve()]:
        if any(target == folder or folder in target.parents for folder in protected):
            parser.error('Output must not modify source catalogs')
    report = build_report(ROOT / 'src/data/new-documents')
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    generator.generate(args.report, args.output, prefix='sharebility-', preserve_pilot=False)
    print(json.dumps({key: value for key, value in report.items() if key != 'documents'}, indent=2))


if __name__ == '__main__':
    main()