"""Authorized offline recovery. Session comes from a private file, never the cache.

Season membership comes from source navigation, not unreliable episode titles.
Exact links are exported separately; only endpoint-validated seasons are merged.
"""
import argparse
import concurrent.futures as cf
import json
import os
import re
import threading
import urllib.parse as url
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from import_mobifliks_series import DATA, POSTERS, ROOT, SITE, UA, listing, slugify, valid

CACHE = Path(ROOT) / '.import-cache/series-exact-v2.json'
REPORT = CACHE.with_name('series-exact-report.json')
EXPORT = CACHE.with_name('series-exact-links.json')
local = threading.local()


def atomic(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')))
    os.replace(tmp, path)


def page(href, cookie):
    target = url.urljoin(SITE, href)
    if url.urlparse(target).hostname != 'www.mobifliks.com':
        raise ValueError('Unexpected page host')
    if not hasattr(local, 'session'):
        local.session = requests.Session()
        local.session.cookies.set('PHPSESSID', cookie, domain='www.mobifliks.com', path='/')
    r = local.session.get(target, headers=UA, timeout=30, allow_redirects=False)
    r.raise_for_status()
    return BeautifulSoup(r.text, 'lxml')


def season_tabs(soup):
    tabs = {}
    for a in soup.select('a[href]'):
        parsed = url.urlparse(a['href'])
        q = url.parse_qs(parsed.query)
        if parsed.path.endswith('series-season.php') and q.get('cat_id'):
            label = a.get_text(' ', strip=True)
            key = q['cat_id'][0]
            tabs.setdefault(key, {'label': label, 'href': a['href']})
    return list(tabs.values())


def episodes(soup):
    """Deduplicate watch/download buttons by source identity, preserving order."""
    entries = {}
    for a in soup.select('a[href]'):
        parsed = url.urlparse(url.urljoin(SITE, a['href']))
        q = url.parse_qs(parsed.query)
        ids = q.get('eps_id')
        if not ids:
            continue
        eid = ids[0]
        entry = entries.setdefault(eid, {'id': eid})
        if parsed.path.endswith('downloadepisode2.php'):
            entry['page'] = a['href']
        if (parsed.hostname in ('mobifliks.info', 'www.mobifliks.info')
                and parsed.path == '/downloadserie.php' and q.get('file')):
            file = q['file'][0]
            if file.startswith('luganda/') and '..' not in file.split('/') and file.lower().endswith('.mp4'):
                entry['url'] = 'https://mobifliks.info/downloadserie.php?' + url.urlencode({'file': file, 'eps_id': eid})
    return list(entries.values())


def recover(item, cookie):
    soup = page('downloadseries2.php?' + url.urlencode({'series_id': item['id'], 'series_name': item['name']}), cookie)
    tabs = season_tabs(soup)
    if not tabs and not episodes(soup):
        return {'status': 'unavailable', 'name': item['name']}
    tabs = tabs or [{'label': 'Parts', 'href': None}]
    seasons = []
    for i, tab in enumerate(tabs):
        eps = episodes(page(tab['href'], cookie) if tab['href'] else soup)
        missing = [e for e in eps if 'url' not in e and e.get('page')]
        # Episode pages can expose all links for the series; match by eps_id, never position.
        if missing:
            found = {e['id']: e for e in episodes(page(missing[0]['page'], cookie))}
            for e in eps:
                if found.get(e['id'], {}).get('url'):
                    e['url'] = found[e['id']]['url']
        for e in eps:
            if 'url' not in e and e.get('page'):
                found = {v['id']: v for v in episodes(page(e['page'], cookie))}
                if found.get(e['id'], {}).get('url'):
                    e['url'] = found[e['id']]['url']
        complete = bool(eps) and all('url' in e for e in eps)
        approved = complete and valid(eps[0]['url']) and (len(eps) == 1 or valid(eps[-1]['url']))
        match = re.search(r'Season\s+(\d+)', tab['label'], re.I)
        seasons.append({'season': int(match.group(1)) if match else i + 1,
                        'label': tab['label'], 'episodes': eps,
                        'status': 'validated endpoints' if approved else 'unverified'})
    return {'status': 'extracted', 'name': item['name'], 'thumb': item['thumb'], 'seasons': seasons}


def identity(name):
    title = re.split(r'\s+\(|\s+-\s+', name)[0].strip()
    m = re.search(r'\bVJ\s*-?\s*([A-Za-z0-9]+(?:\s+[A-Z])?)', name, re.I)
    return title, 'VJ ' + m.group(1).strip() if m else ''


def merge(cache):
    data = json.loads(Path(DATA).read_text())
    added = updated = 0
    for sid, result in cache.items():
        approved = [s for s in result.get('seasons', []) if s['status'] == 'validated endpoints']
        if not approved:
            continue
        title, vj = identity(result['name'])
        entry = next((s for s in data if s.get('sourceId') == sid or
                      (s['title'].casefold() == title.casefold() and s['vj'].casefold() == vj.casefold())), None)
        if entry is None:
            entry = {'title': title, 'vj': vj, 'slug': slugify(title + ' ' + vj), 'thumbnail': None, 'template': '', 'seasons': []}
            if any(s['slug'] == entry['slug'] for s in data):
                continue
            data.append(entry)
            added += 1
        else:
            updated += 1
        # Exact arrays avoid incorrect offsets when an earlier season is unavailable.
        entry['sourceId'] = sid
        entry['seasons'] = [{'season': s['season'], 'label': s['label'], 'episodes': len(s['episodes']),
                             'urls': [e['url'] for e in s['episodes']]} for s in approved]
        if not entry['thumbnail'] and result.get('thumb'):
            p = Path(POSTERS) / (entry['slug'] + '.jpg')
            try:
                if not p.exists():
                    thumb = result['thumb'].replace('../admin/thumbs/', '')
                    r = requests.get(SITE + 'admin/thumbs/' + url.quote(thumb), headers=UA, timeout=20)
                    if r.status_code == 200 and r.content[:2] == b'\xff\xd8':
                        p.write_bytes(r.content)
                if p.exists():
                    entry['thumbnail'] = '/local-media/series/' + p.name
            except requests.RequestException:
                pass
    data.sort(key=lambda s: s['title'].casefold())
    atomic(DATA, data)
    report = {'processed': len(cache), 'added': added, 'updated': updated, 'total': len(data),
              'validatedSeasons': sum(s['status'] == 'validated endpoints' for r in cache.values() for s in r.get('seasons', [])),
              'unverifiedSeasons': sum(s['status'] != 'validated endpoints' for r in cache.values() for s in r.get('seasons', [])),
              'unavailableSeries': sum(r['status'] != 'extracted' for r in cache.values())}
    atomic(REPORT, report)
    atomic(EXPORT, cache)
    print(json.dumps(report), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--session-file', required=True)
    parser.add_argument('--ids', nargs='*')
    parser.add_argument('--workers', type=int, default=8)
    args = parser.parse_args()
    cookie = Path(args.session_file).read_text().strip()
    probe = page('downloadepisode2.php?eps_id=52439&series_id=1470', cookie)
    if not any(e.get('url') for e in episodes(probe)):
        raise SystemExit('Session expired: no authenticated download links. Catalog unchanged.')
    items = listing()
    if args.ids:
        items = [i for i in items if i['id'] in args.ids]
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    todo = [i for i in items if i['id'] not in cache or cache[i['id']]['status'] == 'error']
    print('Listed', len(items), 'pending', len(todo), flush=True)
    def run(item):
        try:
            return item['id'], recover(item, cookie)
        except Exception:
            return item['id'], {'status': 'error', 'name': item['name']}
    with cf.ThreadPoolExecutor(args.workers) as pool:
        for sid, result in pool.map(run, todo):
            cache[sid] = result
            atomic(CACHE, cache)
            if len(cache) % 25 == 0:
                print('Processed', len(cache), flush=True)
    merge(cache)


if __name__ == '__main__':
    main()