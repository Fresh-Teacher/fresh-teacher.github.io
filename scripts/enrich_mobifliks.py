"""Public movie-page baseline enrichment; only parsed metadata is cached, never account HTML.

Run: python3 scripts/enrich_mobifliks.py --help
No streams are added or changed. A missing page/field is reported, not fabricated.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
from pathlib import Path
import re
import threading
from urllib.parse import parse_qs, urlencode, urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from import_mobifliks_luganda import parse_listing
from metadata_common import GENRES, fetch, load_catalogs, normalize, save, title_key

ORIGIN = 'https://www.mobifliks.com'
CATEGORIES = {4: 'Luganda Translated Movies', 5: 'Cartoons and Animations', 2: 'English Movies'}
BASELINE_FIELDS = ('overview', 'cast', 'director', 'genres', 'thumbnail')
local = threading.local()


def session():
    if not hasattr(local, 'session'):
        local.session = requests.Session()
        local.session.headers['User-Agent'] = 'FreshFlix-Metadata/1.0'
    return local.session


def parse_metadata(html):
    soup = BeautifulSoup(html, 'html.parser')
    data = {}
    labels = {'the plot': 'overview', 'plot': 'overview', 'stars': 'cast',
              'director': 'director', 'genre': 'genres'}
    for label in soup.find_all(['b', 'strong']):
        field = labels.get(label.get_text(' ', strip=True).lower().strip(' :'))
        if not field:
            continue
        container = label.find_parent('p') or label.parent
        text = container.get_text(' ', strip=True)
        value = re.sub(r'^.*?' + re.escape(label.get_text(' ', strip=True)), '', text, count=1).strip(' :')
        if not value or value.lower() in ('n/a', 'unknown', 'none', '-'):
            continue
        if field in ('genres', 'cast'):
            names = [n.strip() for n in re.split(r'[,;]', value) if n.strip()]
            data[field] = ([{'name': n, 'profile': None} for n in names[:5]] if field == 'cast' else names)
        else:
            data[field] = value
    # The main movie artwork, not the logo, payment logos, or recommendation posters.
    image = soup.select_one('img.margin-bottom[alt]')
    if image and image.get('src'):
        src = urljoin(ORIGIN, image['src'])
        nested = parse_qs(urlparse(src).query).get('src', [])
        data['thumbnail'] = urljoin(ORIGIN, nested[0]) if nested else src
    if data.get('genres'):
        data['genreIds'] = sorted({GENRES[g.lower()] for g in data['genres'] if g.lower() in GENRES})
    return data


def vj_key(value):
    value = re.sub(r'^vj\s*', '', value, flags=re.I)
    return re.sub(r'[^a-z0-9]', '', value.lower()).replace('junoir', 'junior').replace('junio', 'junior')


def match_source(entry, rows, original=False):
    candidates = [r for r in rows if normalize(r.get('title', '')) == normalize(entry['title'])
                  and r.get('year') == entry['year'] and (r['category_id'] == 2) == original]
    if not original:
        candidates = [r for r in candidates if vj_key(r.get('vj', '')) == vj_key(entry.get('vj', ''))]
    # Never select an arbitrary result if two different pages claim the same identity.
    unique = {r['vid_id']: r for r in candidates}
    return next(iter(unique.values())) if len(unique) == 1 else None


def needs_baseline(entry):
    return any(not entry.get(field) for field in BASELINE_FIELDS)


def merge_baseline(entry, data, missing_only=False):
    result = dict(entry)
    for key, value in data.items():
        if key not in (*BASELINE_FIELDS, 'genreIds'):
            continue
        if key == 'genreIds':
            result[key] = sorted(set(result.get(key, [])) | set(value))
        elif missing_only and result.get(key):
            continue
        elif value:
            if key == 'cast' and result.get('cast'):
                existing = {normalize(c['name']): c for c in result['cast']}
                result['cast'] = [c | existing.get(normalize(c['name']), {}) for c in value]
            else:
                result[key] = value
    return result


def listing(category, cache, delay):
    rows, seen = [], set()
    for page in range(1, 1001):
        path = cache / f'listing-{category}-{page}.json'
        if path.exists():
            found = json.loads(path.read_text())
        else:
            html = fetch(session(), ORIGIN + '/displayvideos.php', params={
                'page': page, 'cat_id': category, 'category': CATEGORIES[category]}, delay=delay).text
            parsed, _ = parse_listing(html, page, category)
            found = [{k: r[k] for k in ('vid_id', 'category_id', 'title', 'year', 'vj') if k in r} for r in parsed]
            save(path, found)
        if not found:
            return rows
        fingerprint = tuple(sorted(r['vid_id'] for r in found))
        if fingerprint in seen:
            raise RuntimeError('Repeated listing page; refusing incomplete pagination')
        seen.add(fingerprint)
        rows.extend(found)
    raise RuntimeError('Listing exceeded safety limit')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--catalog', action='append', type=Path)
    p.add_argument('--cache', type=Path, default=Path('/tmp/freshflix-metadata/mobifliks'))
    p.add_argument('--workers', type=int, choices=range(1, 6), default=5)
    p.add_argument('--delay', type=float, default=0.25, help='Pause per worker after each successful request')
    p.add_argument('--limit', type=int, default=0, help='Limit unique source pages for a sample run; 0 means all')
    p.add_argument('--missing-only', action='store_true', help='Fetch incomplete releases and fill missing fields without replacing existing metadata')
    args = p.parse_args()
    if args.delay < 0 or args.limit < 0:
        p.error('delay and limit must be nonnegative')
    catalogs = load_catalogs(args.catalog)
    rows = []
    for cat in CATEGORIES:
        rows.extend(listing(cat, args.cache, args.delay))
        print(f'Indexed category {cat}; {len(rows)} total pages identified', flush=True)
    lookup = {}
    for row in rows:
        if row.get('title') and row.get('year'):
            lookup.setdefault(title_key(row), []).append(row)
    jobs, matched, gaps = {}, {}, []
    for path, entries in catalogs:
        for i, entry in enumerate(entries):
            if args.missing_only and not needs_baseline(entry):
                continue
            row = match_source(entry, lookup.get(title_key(entry), []), 'non-translated' in path.name)
            if row:
                jobs[row['vid_id']] = row
                matched[(str(path), i)] = row['vid_id']
            else:
                gaps.append({'catalog': path.name, 'title': entry['title'], 'year': entry['year'], 'status': 'no_unique_source_page'})
    if args.limit:
        jobs = dict(list(jobs.items())[:args.limit])

    def enrich(row):
        cache = args.cache / f"movie-{row['vid_id']}.json"
        if cache.exists():
            return row['vid_id'], json.loads(cache.read_text())
        html = fetch(session(), ORIGIN + '/downloadvideo.php',
                     params={'vid_id': row['vid_id']}, delay=args.delay).text
        metadata = parse_metadata(html)
        if not metadata.get('overview') and not metadata.get('cast'):
            raise RuntimeError('Movie page lacks expected metadata')
        save(cache, metadata)
        return row['vid_id'], metadata

    results, failures = {}, []
    def checkpoint():
        for path, entries in catalogs:
            for i, entry in enumerate(entries):
                metadata = results.get(matched.get((str(path), i)))
                if metadata:
                    entries[i] = merge_baseline(entry, metadata, args.missing_only)
            save(path, entries)
    with ThreadPoolExecutor(args.workers) as pool:
        futures = {pool.submit(enrich, row): row for row in jobs.values()}
        for done, future in enumerate(as_completed(futures), 1):
            row = futures[future]
            try:
                vid, metadata = future.result()
                results[vid] = metadata
            except (RuntimeError, ValueError):
                failures.append({'title': row.get('title', ''), 'vid_id': row['vid_id'], 'status': 'page_failed'})
            if done % 100 == 0:
                checkpoint()
                print(f'Processed {done}/{len(jobs)} source pages; {len(failures)} failures', flush=True)
    checkpoint()
    fields = BASELINE_FIELDS
    coverage = {path.name: {'entries': len(entries), **{f: sum(bool(e.get(f)) for e in entries) for f in fields}}
                for path, entries in catalogs}
    report = {'coverage': coverage, 'unmatched': gaps, 'failed': failures,
              'processed_pages': len(results), 'sample_limit': args.limit}
    save(args.cache / 'report.json', report)
    print(json.dumps({'coverage': coverage, 'unmatched': len(gaps), 'failed': len(failures)}), flush=True)


if __name__ == '__main__':
    main()