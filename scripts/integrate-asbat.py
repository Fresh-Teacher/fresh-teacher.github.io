#!/usr/bin/env python3
"""Audit staged Asbat records and emit separate, validated static overlays."""
import argparse
from collections import Counter
import hashlib
import importlib.util
import json
from pathlib import Path
import re
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parents[1]
HOSTS = {'asbatdigitallibrary.org', 'www.asbatdigitallibrary.org'}
spec = importlib.util.spec_from_file_location('provider_rules', ROOT / 'scripts/integrate-sharebility.py')
rules = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rules)
# Share the reviewed conservative curriculum rules, not Sharebility URL rules.
classify = rules.classify
generator = rules.generator


def supported_url(url):
    try:
        parsed = urlparse(url)
        keys = parse_qs(parsed.query).get('key', [])
        return bool(parsed.scheme == 'https' and parsed.hostname in HOSTS
                    and not parsed.username and not parsed.password and not parsed.port
                    and parsed.path == '/api/cloudflare/view' and len(keys) == 1
                    and not re.search(r'[\x00-\x1f\\]', keys[0])
                    and re.search(r'\.(?:pdf|docx?|pptx?|xlsx?|ppsx?|odt|ods|odp|rtf|txt|zip|rar|7z|tar|gz|tgz|bz2|xz|zipx)$', keys[0], re.I))
    except ValueError:
        return False


def build_report(catalog):
    documents, review = [], []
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
                review.append({'category': path.stem, 'item': item,
                               'reason': 'Unsupported Asbat file URL; original source retained, not integrated'})
                continue
            documents.append(classify(path.stem, item))
    if not documents:
        raise ValueError('No staged Asbat records found')
    return {'provider': 'Asbat', 'catalogModified': False,
            'total': len(documents) + len(review), 'integratedTotal': len(documents),
            'reviewTotal': len(review), 'review': review, 'catalogSha256': digest.hexdigest(),
            'verification': 'Source matching and route validation only; external availability and permissions are not audited.',
            'classes': dict(sorted(Counter(row['class'] or row['level'] or 'General' for row in documents).items())),
            'placements': dict(sorted(Counter(row['placement'] for row in documents).items())),
            'documents': documents}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report', type=Path, default=ROOT / '.lovable/audits/asbat-integration/report.json')
    parser.add_argument('--output', type=Path, default=ROOT / 'src/data/integrated-documents')
    args = parser.parse_args()
    protected = [ROOT / 'src/data/new-documents', ROOT / 'src/data/catalog']
    for target in [args.report.resolve(), args.output.resolve()]:
        if any(target == folder or folder in target.parents for folder in protected):
            parser.error('Output must not modify source catalogs')
    report = build_report(ROOT / 'src/data/new-documents')
    # Validate all sources and destinations before saving the audit or overlays.
    import tempfile
    with tempfile.TemporaryDirectory() as folder:
        audit = Path(folder) / 'report.json'
        audit.write_text(json.dumps(report, ensure_ascii=False))
        generator.generate(audit, args.output, prefix='asbat-', preserve_pilot=False)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({key: value for key, value in report.items() if key not in {'documents', 'review'}}, indent=2))


if __name__ == '__main__':
    main()