"""Conservative, resumable TMDB upgrades for only the two local movie catalogs.

TMDB_API_KEY is read from the environment. Matching never rewrites title/year/VJ/streams.
Use --overrides for reviewed localized-title matches (a JSON object of title|year to TMDB id).
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
from pathlib import Path
import threading
import requests
from metadata_common import fetch, load_catalogs, normalize, save, title_key

local = threading.local()
UPGRADE_FIELDS = ('tmdbId', 'poster', 'backdrop', 'rating', 'voteCount', 'runtime',
                  'overview', 'tagline', 'genres', 'genreIds', 'director', 'cast', 'trailerKey')


def needs_upgrade(entry):
    return (any(not entry.get(field) for field in
                ('tmdbId', 'poster', 'backdrop', 'overview', 'director', 'genres', 'runtime', 'cast'))
            or not any(c.get('profile') for c in entry.get('cast', [])))


def known_match(entries, override=None):
    if override:
        return override
    ids = {e['tmdbId'] for e in entries if e.get('tmdbId')}
    if len(ids) > 1:
        raise ValueError('Conflicting saved movie identities require a reviewed override')
    return next(iter(ids), None)


def select_match(entry, results):
    names = {normalize(entry['title'])}
    valid = [r for r in results if names.intersection({normalize(r.get('title', '')), normalize(r.get('original_title', ''))})
             and r.get('release_date', '')[:4].isdigit()
             and abs(int(r['release_date'][:4]) - entry['year']) <= 1]
    exact = [r for r in valid if int(r['release_date'][:4]) == entry['year']]
    valid = exact or valid
    return valid[0] if len(valid) == 1 else None


def upgrades(detail):
    result = {'tmdbId': detail['id']}
    for source, target in [('poster_path', 'poster'), ('backdrop_path', 'backdrop')]:
        if detail.get(source):
            result[target] = detail[source]
    for source, target in [('vote_average', 'rating'), ('vote_count', 'voteCount')]:
        if detail.get('vote_count', 0) > 0 and detail.get(source) is not None:
            result[target] = detail[source]
    mins = detail.get('runtime')
    if mins:
        result['runtime'] = f'{mins // 60}h {mins % 60}m'
    for field in ('overview', 'tagline'):
        if detail.get(field):
            result[field] = detail[field]
    if detail.get('genres'):
        result['genres'] = [g['name'] for g in detail['genres']]
        result['genreIds'] = [g['id'] for g in detail['genres']]
    crew = detail.get('credits', {}).get('crew', [])
    directors = [c['name'] for c in crew if c.get('job') == 'Director']
    if directors:
        result['director'] = ', '.join(directors)
    result['cast'] = [{'name': c['name'], 'profile': c.get('profile_path'), 'character': c.get('character', '')}
                      for c in detail.get('credits', {}).get('cast', [])[:5]]
    trailers = [v for v in detail.get('videos', {}).get('results', [])
                if v.get('site') == 'YouTube' and v.get('type') == 'Trailer' and v.get('key')]
    official = next((v for v in trailers if v.get('official')), None)
    if official or trailers:
        result['trailerKey'] = (official or trailers[0])['key']
    return result


def merge_upgrade(entry, data, missing_only=False):
    result = dict(entry)
    for field, value in data.items():
        if field not in UPGRADE_FIELDS:
            continue
        if field == 'cast':
            if result.get('cast'):
                photos = {normalize(c['name']): c for c in value}
                result['cast'] = [c | {k: v for k, v in photos.get(normalize(c['name']), {}).items()
                                      if k != 'name' and v and (not missing_only or not c.get(k))}
                                  for c in result['cast'][:5]]
            elif value:
                result[field] = value
        elif field in ('overview', 'director', 'genres'):
            if not result.get(field) and value:
                result[field] = value
        elif field == 'genreIds':
            result[field] = sorted(set(result.get(field, [])) | set(value))
        elif missing_only and result.get(field):
            continue
        elif value is not None:
            result[field] = value
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--catalog', action='append', type=Path)
    p.add_argument('--cache', type=Path, default=Path('/tmp/freshflix-metadata/tmdb'))
    p.add_argument('--workers', type=int, choices=range(1, 6), default=5)
    p.add_argument('--delay', type=float, default=0.25, help='Pause per worker; 429 Retry-After is respected')
    p.add_argument('--limit', type=int, default=0)
    p.add_argument('--overrides', type=Path)
    p.add_argument('--retry-unmatched', action='store_true')
    p.add_argument('--missing-only', action='store_true', help='Fetch only incomplete films and preserve existing artwork and ratings')
    args = p.parse_args()
    if args.delay < 0 or args.limit < 0:
        p.error('delay and limit must be nonnegative')
    credential = os.environ.get('TMDB_API_KEY')
    if not credential:
        p.error('TMDB_API_KEY is not configured')
    # Supports both the provider API-key and bearer-token formats without logging either.
    auth_headers = {'Authorization': f'Bearer {credential}'} if '.' in credential else {}
    auth_params = {} if auth_headers else {'api_key': credential}
    catalogs = load_catalogs(args.catalog)
    groups = {}
    for _, entries in catalogs:
        for entry in entries:
            groups.setdefault(title_key(entry), []).append(entry)
    if args.missing_only:
        groups = {key: entries for key, entries in groups.items() if any(needs_upgrade(e) for e in entries)}
    if args.limit:
        groups = dict(list(groups.items())[:args.limit])
    overrides = json.loads(args.overrides.read_text()) if args.overrides else {}

    def request(path, params=None):
        if not hasattr(local, 'session'):
            local.session = requests.Session()
        return fetch(local.session, 'https://api.themoviedb.org/3' + path,
                     params=auth_params | (params or {}), headers=auth_headers, delay=args.delay).json()

    def enrich(key, entries):
        entry = entries[0]
        # Filename uses a safe public title/year, never credentials.
        cache = args.cache / (key.replace('|', '-').replace(' ', '_')[:160] + '.json')
        override = overrides.get(key)
        if cache.exists():
            data = json.loads(cache.read_text())
            if (data or not args.retry_unmatched) and (not override or data.get('tmdbId') == override):
                return key, data
        known = known_match(entries, override)
        if not known:
            query = re_clean(entry['title'])
            results = request('/search/movie', {'query': query, 'year': entry['year'], 'include_adult': 'false'}).get('results', [])
            best = select_match(entry, results)
            if not best:
                results = request('/search/movie', {'query': query, 'include_adult': 'false'}).get('results', [])
                best = select_match(entry, results)
            known = best['id'] if best else None
        data = upgrades(request(f'/movie/{known}', {'append_to_response': 'credits,videos'})) if known else {}
        save(cache, data)
        return key, data

    results, failures = {}, []
    def checkpoint():
        for path, entries in catalogs:
            for i, entry in enumerate(entries):
                data = results.get(title_key(entry))
                if data:
                    entries[i] = merge_upgrade(entry, data, args.missing_only)
            save(path, entries)
    with ThreadPoolExecutor(args.workers) as pool:
        futures = {pool.submit(enrich, key, entries): key for key, entries in groups.items()}
        for done, future in enumerate(as_completed(futures), 1):
            key = futures[future]
            try:
                k, data = future.result()
                results[k] = data
            except (RuntimeError, ValueError, KeyError):
                failures.append({'identity': key, 'status': 'request_failed'})
            if done % 100 == 0:
                checkpoint()
                print(f'Processed {done}/{len(groups)} unique films; {sum(bool(v) for v in results.values())} matched', flush=True)
    checkpoint()
    report = {'unique_films': len(groups), 'matched': sum(bool(v) for v in results.values()),
              'unmatched': [k for k, v in results.items() if not v], 'failed': failures, 'sample_limit': args.limit}
    save(args.cache / 'report.json', report)
    print(json.dumps({k: v if not isinstance(v, list) else len(v) for k, v in report.items()}), flush=True)


def re_clean(title):
    import re
    return re.sub(r'\s+part\s*\d+\s*$', '', re.sub(r'\s+by\s+(?:vj\s+)?.*$', '', title, flags=re.I), flags=re.I).strip()


if __name__ == '__main__':
    main()