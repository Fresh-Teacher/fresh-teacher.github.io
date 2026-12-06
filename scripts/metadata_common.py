"""Shared offline catalog utilities. Credentials and raw account HTML never enter output."""
import json
from pathlib import Path
import re
import time
import unicodedata
import requests

ROOT = Path(__file__).resolve().parents[1]
CATALOGS = [ROOT / 'src/data/freshflix/luganda-movies.json',
            ROOT / 'src/data/freshflix/non-translated-movies.json']
GENRES = {'action': 28, 'adventure': 12, 'animation': 16, 'comedy': 35,
          'crime': 80, 'documentary': 99, 'drama': 18, 'family': 10751,
          'fantasy': 14, 'history': 36, 'horror': 27, 'music': 10402,
          'mystery': 9648, 'romance': 10749, 'science fiction': 878,
          'sci-fi': 878, 'tv movie': 10770, 'thriller': 53, 'war': 10752, 'western': 37}


def normalize(title):
    title = re.sub(r'\s+by\s+(?:vj\s+)?.*$', '', title, flags=re.I)
    title = re.sub(r'\s+part\s*\d+\s*$', '', title, flags=re.I)
    title = unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', title.lower().replace('&', ' and ')).strip()


def title_key(entry):
    return f"{normalize(entry['title'])}|{entry['year']}"


def save(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n')
    temporary.replace(path)


def load_catalogs(paths=None):
    return [(Path(p), json.loads(Path(p).read_text())) for p in (paths or CATALOGS)]


def fetch(session, url, *, params=None, headers=None, delay=0.25):
    """Bounded retries; never include URLs, credentials, or provider bodies in errors."""
    for attempt in range(4):
        try:
            response = session.get(url, params=params, headers=headers, timeout=(10, 25))
            if response.status_code in (401, 403):
                raise RuntimeError('Source access denied; check the configured credential')
            if response.status_code == 429 or response.status_code >= 500:
                retry = response.headers.get('Retry-After', '')
                time.sleep(min(float(retry), 60) if retry.isdecimal() else 2 ** (attempt + 1))
                continue
            response.raise_for_status()
            time.sleep(delay)
            return response
        except requests.RequestException:
            time.sleep(2 ** attempt)
    raise RuntimeError('Source request failed after bounded retries')