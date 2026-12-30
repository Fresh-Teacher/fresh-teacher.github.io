#!/usr/bin/env python3
"""Integrate remaining staged providers in one validated, source-preserving batch."""
import argparse
from collections import Counter
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import tempfile
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('provider_rules', ROOT / 'scripts/integrate-sharebility.py')
rules = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rules)
PROVIDERS = {
    'tutorview': {'api.tutorview.net'},
    'exoticnotes': {'exoticnotes.com'},
    'teacherac': {'teacher.ac'},
    'mukalele': {'mukalele.net', 'www.mukalele.net'},
}
FILE = re.compile(r'\.(?:pdf|docx?|pptx?|xlsx?|ppsx?|odt|ods|odp|rtf|txt|zip|rar|7z|tar|gz|tgz|bz2|xz|zipx)$', re.I)


def supported_url(provider, url):
    try:
        parsed = urlparse(url)
        path = unquote(parsed.path)
        if (parsed.scheme != 'https' or parsed.hostname not in PROVIDERS[provider]
                or parsed.username or parsed.password or parsed.port or parsed.fragment
                or re.search(r'[\x00-\x1f\\]', unquote(url))
                or any(part in {'.', '..'} for part in path.split('/'))):
            return False
        if provider == 'tutorview':
            files = parse_qs(parsed.query).get('file', [])
            return bool(parsed.path == '/api/v1/main/r2_file' and len(files) == 1
                        and re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9._ -]*', files[0]) and FILE.search(files[0]))
        if not FILE.search(path):
            return False
        if provider == 'exoticnotes':
            return bool(re.fullmatch(r'/(?:books|(?:notes|papers|schemes-of-work)/(?:primary|nursery|university|secondary/(?:a-level|o-level)))/download/file/[^/]+', parsed.path))
        return parsed.path.startswith('/wp-content/uploads/' if provider == 'teacherac' else '/sharebility/uploads/')
    except (ValueError, KeyError):
        return False


def build_reports(catalog):
    reports = {name: {'provider': name, 'documents': [], 'review': []} for name in PROVIDERS}
    digest = hashlib.sha256()
    for path in sorted(Path(catalog).glob('*.json')):
        data = path.read_bytes()
        digest.update(path.name.encode() + b'\0' + data)
        if path.stem == 'index':
            continue
        for item in json.loads(data):
            host = urlparse(item.get('pdfUrl', '')).hostname
            provider = next((name for name, hosts in PROVIDERS.items() if host in hosts), None)
            if not provider:
                continue
            report = reports[provider]
            if not supported_url(provider, item['pdfUrl']):
                report['review'].append({'category': path.stem, 'item': item, 'reason': 'Unsupported or unsafe file URL; original Beta record retained'})
            else:
                report['documents'].append(rules.classify(path.stem, item))
    for report in reports.values():
        report.update(catalogModified=False, catalogSha256=digest.hexdigest(),
                      total=len(report['documents']) + len(report['review']),
                      integratedTotal=len(report['documents']), reviewTotal=len(report['review']),
                      verification='Source matching and route validation only; external file availability, contents and permissions not audited.',
                      classes=dict(sorted(Counter(row['class'] or row['level'] or 'General' for row in report['documents']).items())),
                      placements=dict(sorted(Counter(row['placement'] for row in report['documents']).items())))
        if not report['total']:
            raise ValueError(f"No staged records for {report['provider']}")
    return reports


def generate_batch(reports, output, audit_dir):
    output, audit_dir = Path(output).resolve(), Path(audit_dir).resolve()
    for target in [output, audit_dir]:
        for protected in [ROOT / 'src/data/new-documents', ROOT / 'src/data/catalog']:
            if target == protected or protected in target.parents:
                raise ValueError('Output must not modify source catalogs')
    # Stage every provider first: an invalid source/destination aborts the whole batch.
    with tempfile.TemporaryDirectory() as folder:
        stage = Path(folder)
        for provider, report in reports.items():
            audit = stage / f'{provider}-report.json'
            audit.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
            rules.generator.generate(audit, stage / 'overlays', prefix=f'{provider}-', preserve_pilot=False)
        output.mkdir(parents=True, exist_ok=True)
        audit_dir.mkdir(parents=True, exist_ok=True)
        for path in sorted((stage / 'overlays').glob('*.json')):
            (output / path.name).write_bytes(path.read_bytes())
        for path in sorted(stage.glob('*-report.json')):
            (audit_dir / path.name).write_bytes(path.read_bytes())
    return {name: {k: v for k, v in report.items() if k not in {'documents', 'review'}} for name, report in reports.items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'src/data/integrated-documents')
    parser.add_argument('--audit-dir', type=Path, required=True)
    args = parser.parse_args()
    summary = generate_batch(build_reports(ROOT / 'src/data/new-documents'), args.output, args.audit_dir)
    (args.audit_dir / 'summary.json').write_text(json.dumps(summary, indent=2) + '\n')
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    main()
