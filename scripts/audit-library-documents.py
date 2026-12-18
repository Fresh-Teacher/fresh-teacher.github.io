#!/usr/bin/env python3
"""Read-only, resumable Cloudflare/upstream audit. Python standard library only."""
import argparse
import concurrent.futures
import csv
import hashlib
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

BASE = 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev'
EXTENSIONS = {'.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.rtf', '.zip', '.rar'}
HOSTS = {'api.tutorview.net', 'docs.google.com', 'drive.google.com', 'drive.usercontent.google.com',
         'exoticnotes.com', 'raw.githubusercontent.com', 'sharebility.b-cdn.net', 'sharebility.net',
         'teacher.ac', 'www.asbatdigitallibrary.org', 'www.mukalele.net'}
VIDEO_HOSTS = {'youtube.com', 'www.youtube.com', 'youtu.be'}


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def stored_key(source):
    """Match cloudflareDocumentUrl exactly; hash the unmodified catalog URL."""
    url = urllib.parse.urlsplit(source)
    if (url.scheme != 'https' or url.hostname not in HOSTS or url.username or url.password
            or url.port or (url.hostname == 'raw.githubusercontent.com' and not url.path.startswith('/Fresh-Teacher/'))):
        return None
    def extension(value):
        match = re.search(r'\.[a-z0-9]+$', value, re.I)
        return match[0].lower() if match and match[0].lower() in EXTENSIONS else ''
    ext = extension(url.path) or next((extension(v) for _, v in urllib.parse.parse_qsl(url.query)
                                     if extension(v)), '')
    return 'docs/' + hashlib.sha1(source.encode()).hexdigest()[:20] + ext


def collect_catalog(root):
    """Walk records recursively, including document shards and integrated item wrappers."""
    documents, excluded = {}, Counter()
    def walk(value, file, pointer=''):
        if isinstance(value, dict):
            source = value.get('pdfUrl')
            if isinstance(source, str):
                host = urllib.parse.urlsplit(source).hostname
                if host in VIDEO_HOSTS:
                    excluded['video_entries'] += 1
                else:
                    record = documents.setdefault(source, {'source_url': source, 'title': value.get('title', ''),
                                                           'references': []})
                    record['references'].append({'catalog': file, 'pointer': pointer})
            for key, child in value.items():
                escaped = str(key).replace('~', '~0').replace('/', '~1')
                walk(child, file, pointer + '/' + escaped)
        elif isinstance(value, list):
            for index, child in enumerate(value):
                walk(child, file, pointer + '/' + str(index))
    for file in sorted((root / 'src/data').rglob('*.json')):
        # Fail loudly on malformed catalogs, rather than silently undercounting.
        walk(json.loads(file.read_text()), file.relative_to(root).as_posix())
    return sorted(documents.values(), key=lambda item: item['source_url']), dict(excluded)


def upstream_url(source):
    """Probe Google file delivery, not a public HTML preview/sign-in page."""
    url = urllib.parse.urlsplit(source)
    query = dict(urllib.parse.parse_qsl(url.query))
    if url.hostname in {'drive.google.com', 'drive.usercontent.google.com'}:
        match = re.search(r'/file/d/([\w-]+)', url.path)
        file_id = match[1] if match else query.get('id')
        if file_id:
            params = {'export': 'download', 'id': file_id}
            if query.get('resourcekey'):
                params['resourcekey'] = query['resourcekey']
            return 'https://drive.google.com/uc?' + urllib.parse.urlencode(params)
    if url.hostname == 'docs.google.com':
        match = re.search(r'^/(document|spreadsheets|presentation)/d/([\w-]+)', url.path)
        if match:
            suffix = '/export?format=pdf' if match[1] == 'document' else '/export/pdf' if match[1] == 'presentation' else '/export?format=xlsx'
            return f'https://docs.google.com/{match[1]}/d/{match[2]}' + suffix
    return source


class Probe:
    def __init__(self, timeout=12, attempts=3, interval=0.25):
        self.timeout, self.attempts, self.interval = timeout, attempts, interval
        self.lock, self.next_request = threading.Lock(), {}

    def throttle(self, url):
        host = urllib.parse.urlsplit(url).netloc
        with self.lock:
            now = time.monotonic()
            start = max(now, self.next_request.get(host, now))
            self.next_request[host] = start + self.interval
        time.sleep(max(0, start - time.monotonic()))

    def once(self, url):
        self.throttle(url)
        # Always bounded GET: HEAD 200 can be a CAPTCHA/HTML page, not a file.
        request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0',
                                                       'Range': 'bytes=0-4095', 'Accept-Encoding': 'identity'})
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                body = response.read(4096)
                content_type = response.headers.get('Content-Type', '').lower()
                sample = body.lstrip().lower()
                html = ('text/html' in content_type or sample.startswith((b'<!doctype html', b'<html')))
                if html or not body:
                    state = 'review'
                elif 200 <= response.status < 300:
                    state = 'present'
                else:
                    state = 'review'
                return {'state': state, 'status': response.status, 'content_type': content_type,
                        'final_url': response.url, 'reason': 'html_or_empty_response' if html or not body else 'file_bytes_received'}
        except urllib.error.HTTPError as error:
            return {'state': 'missing' if error.code in (404, 410) else 'review',
                    'status': error.code, 'reason': str(error), 'retry_after': error.headers.get('Retry-After', '')}
        except (OSError, ValueError) as error:
            return {'state': 'review', 'status': None, 'reason': str(error)}

    def __call__(self, url):
        history = []
        for attempt in range(self.attempts):
            result = self.once(url)
            history.append(result)
            if result['state'] == 'present':
                break
            if attempt + 1 < self.attempts:
                retry = result.get('retry_after', '')
                time.sleep(max(2 ** attempt, min(int(retry), 60) if retry.isdigit() else 0))
        # Any ambiguous response prevents a confirmed-missing classification.
        state = 'present' if any(r['state'] == 'present' for r in history) else (
            'missing' if len(history) >= 2 and all(r['state'] == 'missing' for r in history) else 'review')
        return {**result, 'state': state, 'attempts': history}


def classify(stored, upstream):
    if stored['state'] == 'present':
        return 'cloudflare_present'
    if stored['state'] != 'missing':
        return 'manual_review'
    if upstream['state'] == 'present':
        return 'reupload'
    if upstream['state'] == 'missing':
        return 'prune_candidate'
    return 'manual_review'


def audit(record, probe):
    source = record['source_url']
    key = stored_key(source)
    if key is None:
        return {**record, 'category': 'unsupported_source', 'checked_at': timestamp(), 'object_key': ''}
    stored = probe(BASE + '/' + key)
    upstream = {'state': 'not_checked'} if stored['state'] == 'present' else probe(upstream_url(source))
    return {**record, 'object_key': key, 'cloudflare_url': BASE + '/' + key,
            'upstream_url': upstream_url(source), 'cloudflare': stored, 'upstream': upstream,
            'category': classify(stored, upstream), 'checked_at': timestamp()}


def reports(output, records, total, excluded):
    counts = Counter(r['category'] for r in records)
    summary = {'generated_at': timestamp(), 'unique_catalog_documents': total,
               'audited_documents': len(records), 'pending_documents': total - len(records),
               'complete': len(records) == total, 'categories': dict(counts), 'excluded': excluded,
               'note': 'Counts refer to catalog URLs, not every object in the bucket. Removal candidates require review; no files are changed.'}
    (output / 'summary.json').write_text(json.dumps(summary, indent=2))
    (output / 'audit.json').write_text(json.dumps(records, indent=2))
    fields = ['title', 'source_url', 'object_key', 'cloudflare_url', 'category', 'cloudflare_state',
              'cloudflare_status', 'upstream_state', 'upstream_status', 'checked_at', 'references']
    for name, subset in [('audit', records)] + [(name, [r for r in records if r['category'] == name])
                                               for name in ['reupload', 'prune_candidate', 'manual_review', 'unsupported_source']]:
        (output / (name + '.json')).write_text(json.dumps(subset, indent=2))
        with (output / (name + '.csv')).open('w', newline='') as handle:
            writer = csv.DictWriter(handle, fieldnames=fields)
            writer.writeheader()
            for record in subset:
                row = {key: record.get(key, '') for key in fields}
                for endpoint in ['cloudflare', 'upstream']:
                    for key in ['state', 'status']:
                        row[endpoint + '_' + key] = record.get(endpoint, {}).get(key, '')
                row['references'] = json.dumps(record['references'])
                # Prevent spreadsheet formula execution from untrusted catalog text.
                writer.writerow({k: "'" + v if isinstance(v, str) and v.startswith(('=', '+', '-', '@', '\t', '\r')) else v
                                 for k, v in row.items()})
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--timeout', type=float, default=12)
    parser.add_argument('--attempts', type=int, default=3)
    parser.add_argument('--interval', type=float, default=0.25, help='Minimum seconds between requests per host')
    parser.add_argument('--limit', type=int, default=0, help='Smoke test only; 0 scans all')
    parser.add_argument('--resume', action='store_true')
    parser.add_argument('--inventory-only', action='store_true', help='Count catalogs without network requests')
    args = parser.parse_args()
    if not 1 <= args.workers <= 16 or args.attempts < 2 or args.timeout <= 0 or args.interval < 0 or args.limit < 0:
        parser.error('Use 1–16 workers, at least 2 attempts, a positive timeout, and nonnegative interval/limit')
    documents, excluded = collect_catalog(args.root)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / 'catalog-inventory.json').write_text(json.dumps(documents, indent=2))
    if args.inventory_only:
        print(json.dumps({'unique_documents': len(documents), 'references': sum(len(r['references']) for r in documents),
                          'migratable': sum(stored_key(r['source_url']) is not None for r in documents), 'excluded': excluded}, indent=2))
        return
    checkpoint = args.output / 'checkpoint.jsonl'
    previous = {}
    if args.resume and checkpoint.exists():
        for line in checkpoint.read_text().splitlines():
            try:
                row = json.loads(line)
                previous[row['source_url']] = row
            except json.JSONDecodeError:
                continue  # Interrupted final append; earlier rows remain usable.
    records = [{**previous[r['source_url']], 'references': r['references']} for r in documents if r['source_url'] in previous]
    pending = [r for r in documents if r['source_url'] not in previous]
    if args.limit:
        pending = pending[:args.limit]
    probe = Probe(args.timeout, args.attempts, args.interval)
    with checkpoint.open('a' if args.resume else 'w') as handle:
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            # Small batches keep submission memory bounded and make interruption resumable.
            for offset in range(0, len(pending), args.workers * 4):
                batch = pending[offset:offset + args.workers * 4]
                for record in pool.map(lambda row: audit(row, probe), batch):
                    records.append(record)
                    handle.write(json.dumps(record) + '\n')
                    handle.flush()
                reports(args.output, records, len(documents), excluded)
                print(f'{len(records)}/{len(documents)} checked', flush=True)
    print(json.dumps(reports(args.output, records, len(documents), excluded), indent=2))


if __name__ == '__main__':
    main()
