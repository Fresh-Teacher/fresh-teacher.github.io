#!/usr/bin/env python3
"""Check Uganda TV/radio streams and YouTube trailers.

Streams: HEAD, then a ranged GET, with browser headers; 3 attempts each before a
stream counts as offline. Writes src/data/live-status.json ({tv: [...ids], radio: [...ids]}).
Trailers: YouTube oEmbed; only a definite 400/401/403/404 on all 3 attempts removes a
trailerKey (network errors and 429/5xx keep it), so available trailers are never hidden.
"""
import json, re, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36',
      'Origin': 'https://freshflix.app', 'Referer': 'https://freshflix.app/'}

def req(url, method='GET', extra=None, timeout=15):
    r = urllib.request.Request(url, method=method, headers={**UA, **(extra or {})})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as res:
            body = res.read(4096) if method == 'GET' else b''
            return res.status, res.headers.get('content-type', ''), body
    except urllib.error.HTTPError as e: return e.code, '', b''
    except Exception: return None, '', b''

def stream_ok(url):
    for _ in range(3):
        s, ct, _b = req(url, 'HEAD')
        if s and 200 <= s < 400: return True
        s, ct, body = req(url, 'GET', {'Range': 'bytes=0-4095'})
        if s and 200 <= s < 400 and (body or 'audio' in ct or 'mpegurl' in ct.lower()): return True
        time.sleep(1)
    return False

def trailer_dead(key):
    url = f'https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={key}&format=json'
    for _ in range(3):
        s, _ct, _b = req(url, 'GET', timeout=12)
        if s == 200: return False
        if s not in (400, 401, 403, 404): return False  # unsure -> keep
        time.sleep(0.5)
    return True

ts = open('src/lib/freshflix/live-tv.ts').read()
preset = ts[ts.index('const ugandaPresets'):ts.index('export const ugandaLiveTvChannels')]
extra = ts[ts.index('const extraLiveTvChannels'):]
extra = extra[:extra.index('];')]
tv = re.findall(r"id: '([^']+)', name: '[^']*', streamUrl: '([^']+)'", preset + extra)
radio = [(r[0], r[5]) for r in json.load(open('src/lib/music/live-stations-catalog.json'))]
with ThreadPoolExecutor(24) as ex:
    tv_off = [i for (i, u), ok in zip(tv, ex.map(lambda x: stream_ok(x[1]), tv)) if not ok]
    radio_off = [i for (i, u), ok in zip(radio, ex.map(lambda x: stream_ok(x[1]), radio)) if not ok]
json.dump({'checkedAt': time.strftime('%Y-%m-%d'), 'tv': tv_off, 'radio': radio_off},
          open('src/data/live-status.json', 'w'), indent=1)
print(f'TV offline {len(tv_off)}/{len(tv)}: {tv_off}\nRadio offline {len(radio_off)}/{len(radio)}: {radio_off}')

for path in ['src/data/freshflix/luganda-movies.json', 'src/data/freshflix/non-translated-movies.json', 'src/data/freshflix/luganda-series.json']:
    raw = open(path, encoding='utf-8').read(); items = json.loads(raw)
    if not isinstance(items, list): continue
    keys = sorted({m['trailerKey'] for m in items if m.get('trailerKey')})
    with ThreadPoolExecutor(16) as ex: dead = {k for k, d in zip(keys, ex.map(trailer_dead, keys)) if d}
    for m in items:
        if m.get('trailerKey') in dead: m['trailerKey'] = None
    out = json.dumps(items, ensure_ascii=False, separators=(',', ':'))
    if dead: open(path, 'w', encoding='utf-8').write(out + ('\n' if raw.endswith('\n') else ''))
    print(f'{path}: {len(dead)}/{len(keys)} trailers unavailable')
