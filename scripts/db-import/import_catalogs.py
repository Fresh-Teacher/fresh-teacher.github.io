#!/usr/bin/env python3
"""Resumable catalog import into the Lovable Cloud database.

Each batch is one transaction that inserts its rows (existing keys are skipped)
and records itself in catalog_import_batches, so a re-run continues after the
last finished batch and never duplicates rows.

  python3 scripts/db-import/import_catalogs.py            # import every section
  python3 scripts/db-import/import_catalogs.py jobs shop  # only these sections
  python3 scripts/db-import/import_catalogs.py --verify   # compare totals only
"""
import glob, json, os, subprocess, sys, time, uuid

# Small lookup files in src/data/music that are not artist records.
LOCAL_MUSIC_CONFIG = {'artists.json', 'baked-artwork.json'}


def local_music_files():
    return [p for p in sorted(glob.glob('src/data/music/*.json')) if os.path.basename(p) not in LOCAL_MUSIC_CONFIG]

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)


def clean(value):
    if isinstance(value, str):
        return value.replace('\x00', '')
    if isinstance(value, list):
        return [clean(v) for v in value]
    if isinstance(value, dict):
        return {k: clean(v) for k, v in value.items()}
    return value


def load(path):
    with open(path, encoding='utf-8') as handle:
        return clean(json.load(handle))


def psql(sql, attempts=6):
    """Run SQL in one psql call. A lost connection is retried: each batch is one
    transaction that skips existing keys, so running it again cannot duplicate rows."""
    for attempt in range(1, attempts + 1):
        result = subprocess.run(['psql', '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1'],
                                input=sql.encode('utf-8', 'replace'), capture_output=True)
        if not result.returncode:
            return result.stdout.decode().strip()
        error = result.stderr.decode('utf-8', 'replace')[:2000]
        connection = 'connection to server' in error or 'server closed the connection' in error or 'timed out' in error
        if not connection or attempt == attempts:
            raise RuntimeError(error)
        print(f'connection problem, retrying ({attempt}/{attempts - 1})', flush=True)
        time.sleep(5 * attempt)


def literal(rows):
    text = json.dumps(rows, ensure_ascii=False)
    tag = '$j' + uuid.uuid4().hex[:10] + '$'
    while tag in text:
        tag = '$j' + uuid.uuid4().hex[:10] + '$'
    return f"{tag}{text}{tag}::jsonb"


def quote(text):
    return "'" + text.replace("'", "''") + "'"


def write_batch(section, key, tables):
    """tables: list of (table, rows). All inserted in one transaction with the checkpoint."""
    parts, counters, total = ['begin;'], [], 0
    for index, (table, rows) in enumerate(tables):
        if not rows:
            continue
        total += len(rows)
        columns = ', '.join(rows[0].keys())
        parts.append(
            f"create temp table _n{index} on commit drop as with ins as (insert into public.{table} ({columns}) "
            f"select {columns} from jsonb_populate_recordset(null::public.{table}, {literal(rows)}) "
            f"on conflict do nothing returning 1) select count(*) as n from ins;")
        counters.append(f"(select n from _n{index})")
    inserted = ' + '.join(counters) or '0'
    parts.append(
        "insert into public.catalog_import_batches (section, batch_key, source_rows, inserted_rows) "
        f"values ({quote(section)}, {quote(key)}, {total}, {inserted}) on conflict do nothing;")
    parts.append('commit;')
    psql('\n'.join(parts))
    return total


def chunks(items, size):
    for start in range(0, len(items), size):
        yield start, items[start:start + size]


def as_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def strings(value):
    return [str(v) for v in value if v is not None] if isinstance(value, list) else []


# ---- sections: each yields (batch_key, builder) where builder() -> [(table, rows)] ----

def jobs_batches():
    base = 'public/data/jobs'
    def summaries():
        return [('catalog_summaries', [{'section': 'jobs', 'key': 'manifest', 'data': load(f'{base}/manifest.json')}])]
    yield 'manifest', summaries
    employers = None
    def employer_rows(start, size=5000):
        def build():
            merged = {}
            for row in load(f'{base}/employers.json'):
                name = (row.get('name') or '').strip()
                if name:
                    merged[name] = merged.get(name, 0) + (as_int(row.get('count')) or 0)
            items = sorted(merged.items())[start:start + size]
            return [('job_employers', [{'name': n, 'job_count': c} for n, c in items])]
        return build
    employers = len({(r.get('name') or '').strip() for r in load(f'{base}/employers.json')} - {''})
    for start in range(0, employers, 5000):
        yield f'employers/{start}', employer_rows(start)
    for path in sorted(glob.glob(f'{base}/details/*.json'), key=lambda p: int(os.path.basename(p)[:-5])):
        def build(path=path):
            rows = []
            for job in load(path).values():
                rows.append({
                    'id': int(job['id']), 'title': job.get('title') or '', 'organization': job.get('organization'),
                    'duty_station': job.get('duty_station'), 'published_at': job.get('published_at_utc') or None,
                    'closing_date': job.get('closing_date'), 'open_status': job.get('open_status'),
                    'source': job.get('source') or 'jobline', 'source_id': job.get('source_id'),
                    'categories': strings(job.get('categories')), 'data': job,
                })
            return [('jobs', rows)]
        yield 'details/' + os.path.basename(path), build


def shop_batches():
    base = 'public/bookshop/catalogue-data'
    yield 'summaries', lambda: [('catalog_summaries', [
        {'section': 'shop', 'key': 'manifest', 'data': load(f'{base}/manifest.json')},
        {'section': 'shop', 'key': 'sellers', 'data': load(f'{base}/sellers.json')}])]
    files = sorted(glob.glob(f'{base}/books/*.json'))
    for start, group in chunks(files, 150):
        def build(group=group):
            rows = []
            for path in group:
                for book in load(path).values():
                    sellers = []
                    for source in book.get('sources') or []:
                        seller = source.get('seller') if isinstance(source, dict) else None
                        if seller and seller not in sellers:
                            sellers.append(seller)
                    price = book.get('price')
                    rows.append({
                        'id': str(book['id']), 'slug': book.get('slug'), 'title': book.get('title') or '',
                        'author': book.get('author'), 'price': None if price is None else as_int(round(float(price))),
                        'currency': book.get('currency'), 'price_status': book.get('priceStatus'),
                        'stock_status': book.get('stockStatus'), 'class_ids': strings(book.get('classIds')),
                        'departments': strings(book.get('departments')), 'category_id': book.get('categoryId'),
                        'subject': book.get('subject'), 'thumbnail': book.get('thumbnail'), 'sellers': sellers,
                        'legacy': bool(book.get('legacy')), 'data': book,
                    })
            return [('shop_items', rows)]
        yield f'books/{os.path.basename(group[0])}', build


def games_batches():
    base = 'public/fresh-games/data'
    yield 'summaries', lambda: [('catalog_summaries', [
        {'section': 'games', 'key': 'manifest', 'data': load(f'{base}/catalog/manifest.json')}])]
    files = sorted(glob.glob(f'{base}/games/*.json'))
    for start, group in chunks(files, 150):
        def build(group=group):
            rows = []
            for path in group:
                for slug, game in load(path).items():
                    rows.append({
                        'slug': str(game.get('slug') or slug), 'title': game.get('title') or '',
                        'category': game.get('category'), 'thumbnail': game.get('thumbnail'),
                        'provider': game.get('provider'), 'tags': strings(game.get('tags')), 'data': game,
                    })
            return [('games', rows)]
        yield f'games/{os.path.basename(group[0])}', build


def music_batches():
    base = 'public/data/music-catalog'
    def summaries():
        rows = [{'section': 'music', 'key': name, 'data': load(f'{base}/{name}.json')} for name in ('summary', 'home', 'browse')]
        for source in ('djerycom', 'freshteacher'):
            rows.append({'section': 'music', 'key': f'{source}-index', 'data': load(f'{base}/{source}/index.json')})
        rows.append({'section': 'music', 'key': 'local-artists', 'data': load('src/data/music/artists.json')})
        return [('catalog_summaries', rows)]
    yield 'summaries', summaries
    def collections():
        rows = []
        for source in ('djerycom', 'freshteacher'):
            for path in sorted(glob.glob(f'{base}/{source}/collections/*.json')):
                item = load(path)
                tracks = item.get('tracks') or []
                rows.append({'source': source, 'id': str(item.get('id') or os.path.basename(path)[:-5]),
                             'title': item.get('title') or '', 'track_count': len(tracks), 'tracks': tracks})
        return [('music_collections', rows)]
    yield 'collections', collections
    for source, files, size in (('catalog', sorted(glob.glob(f'{base}/artists/*.json')), 400), ('local', local_music_files(), 100)):
        for start, group in chunks(files, size):
            def build(group=group, source=source):
                artists, tracks = [], []
                for path in group:
                    item = load(path)
                    artist = item.get('artist') or {}
                    artist_id = os.path.basename(path)[:-5]
                    items = item.get('tracks') or []
                    artists.append({'id': artist_id, 'source': source, 'name': artist.get('name') or '',
                                    'slug': artist.get('slug'), 'track_count': len(items),
                                    'image_url': artist.get('image_url'), 'data': artist})
                    for index, track in enumerate(items):
                        tracks.append({'artist_id': artist_id, 'sort_index': index,
                                       'song_id': None if track.get('song_id', track.get('id')) is None else str(track.get('song_id', track.get('id'))),
                                       'title': track.get('title') or '',
                                       'audio_url': track.get('audio_url') or track.get('audioUrl'),
                                       'cover': track.get('cover'), 'data': track})
                return [('music_artists', artists), ('music_tracks', tracks)]
            yield f'{source}/{os.path.basename(group[0])}', build


def library_batches():
    for source_set, folder in (('integrated', 'src/data/integrated-documents'), ('new', 'src/data/new-documents')):
        for path in sorted(glob.glob(f'{folder}/*.json')):
            name = os.path.basename(path)[:-5]
            count = len(load(path))
            for start in range(0, max(count, 1), 1000):
                def build(path=path, name=name, start=start, source_set=source_set):
                    rows = []
                    for offset, record in enumerate(load(path)[start:start + 1000]):
                        item = record.get('item') if isinstance(record.get('item'), dict) else record
                        rows.append({
                            'source_set': source_set, 'source_file': name, 'sort_index': start + offset,
                            'title': item.get('title') or '', 'description': item.get('description'),
                            'price': None if item.get('price') is None else str(item.get('price')),
                            'pdf_url': item.get('pdfUrl'), 'class_name': record.get('class'),
                            'resource_type': record.get('resourceType'), 'subject': record.get('subject'),
                            'paths': strings(record.get('paths')) or ([record['path']] if record.get('path') else []),
                            'data': record,
                        })
                    return [('library_documents', rows)]
                yield f'{source_set}/{name}#{start}', build
    base = 'src/data/legacy'
    def pages():
        rows = [{'path': path, 'title': page.get('title'), 'description': page.get('description'), 'mode': page.get('mode'),
                 'item_count': as_int(page.get('count')), 'family': page.get('family'), 'data': page}
                for path, page in load(f'{base}/manifest.json').items()]
        return [('library_legacy_pages', rows),
                ('catalog_summaries', [{'section': 'library', 'key': 'legacy-coverage', 'data': load(f'{base}/coverage.json')}])]
    yield 'legacy/pages', pages
    files = sorted(glob.glob(f'{base}/fragments/*.json'))
    for start, group in chunks(files, 40):
        def build(group=group):
            rows = []
            for path in group:
                value = load(path)
                rows.append({'id': os.path.basename(path)[:-5], 'html': value if isinstance(value, str) else json.dumps(value)})
            return [('library_legacy_fragments', rows)]
        yield f'legacy/fragments/{os.path.basename(group[0])}', build


def freshflix_collections():
    base = 'src/data/freshflix'
    yield 'luganda-movies', load(f'{base}/luganda-movies.json')
    yield 'luganda-series', load(f'{base}/luganda-series.json')
    yield 'non-translated-movies', load(f'{base}/non-translated-movies.json')
    maaso = load(f'{base}/maasokulutimbe-movies.json')
    yield 'maasokulutimbe-translated', maaso.get('translated') or []
    yield 'maasokulutimbe-original', maaso.get('original') or []
    yield 'educational-videos', load(f'{base}/educational-videos.json')
    yield 'glorious-videos', load(f'{base}/glorious-videos.json')


def freshflix_batches():
    base = 'src/data/freshflix'
    yield 'summaries', lambda: [('catalog_summaries', [
        {'section': 'freshflix', 'key': 'catalog-summary', 'data': load(f'{base}/catalog-summary.json')}])]
    for collection, items in freshflix_collections():
        for start, group in chunks(items, 500):
            def build(collection=collection, start=start, group=group):
                rows = []
                for offset, item in enumerate(group):
                    genres = item.get('genres') if isinstance(item.get('genres'), list) else item.get('categories')
                    rows.append({
                        'collection': collection, 'sort_index': start + offset, 'title': item.get('title') or '',
                        'year': as_int(item.get('year')), 'vj': item.get('vj'),
                        'href': item.get('href') or item.get('src'),
                        'slug': item.get('slug') or (str(item['id']) if item.get('id') is not None else None),
                        'thumbnail': item.get('thumbnail') or item.get('poster'), 'genres': strings(genres),
                        'tmdb_id': as_int(item.get('tmdbId')), 'data': item,
                    })
                return [('freshflix_titles', rows)]
            yield f'{collection}#{start}', build


SECTIONS = {'jobs': jobs_batches, 'shop': shop_batches, 'library': library_batches,
            'music': music_batches, 'games': games_batches, 'freshflix': freshflix_batches}


def source_totals():
    totals = {}
    totals['jobs'] = sum(len(load(p)) for p in glob.glob('public/data/jobs/details/*.json'))
    totals['shop_items'] = len({k for p in glob.glob('public/bookshop/catalogue-data/books/*.json') for k in load(p)})
    totals['games'] = len({(g.get('slug') or s) for p in glob.glob('public/fresh-games/data/games/*.json') for s, g in load(p).items()})
    artists = glob.glob('public/data/music-catalog/artists/*.json') + local_music_files()
    totals['music_artists'] = len({os.path.basename(p) for p in artists})
    totals['music_tracks'] = sum(len(load(p).get('tracks') or []) for p in artists)
    totals['library_documents'] = sum(len(load(p)) for f in ('integrated-documents', 'new-documents') for p in glob.glob(f'src/data/{f}/*.json'))
    totals['library_legacy_pages'] = len(load('src/data/legacy/manifest.json'))
    totals['library_legacy_fragments'] = len(glob.glob('src/data/legacy/fragments/*.json'))
    totals['freshflix_titles'] = sum(len(items) for _, items in freshflix_collections())
    return totals


def verify():
    ok = True
    for table, expected in source_totals().items():
        actual = int(psql(f'select count(*) from public.{table};'))
        state = 'OK' if actual == expected else 'MISMATCH'
        ok &= actual == expected
        print(f'{state:9} {table}: files {expected:,} / database {actual:,}', flush=True)
    print(psql("select 'database size: ' || pg_size_pretty(pg_database_size(current_database()));"))
    return ok


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--verify' in sys.argv:
        sys.exit(0 if verify() else 1)
    done = set(psql("select section || '|' || batch_key from public.catalog_import_batches;").splitlines())
    for section in (args or list(SECTIONS)):
        ran = skipped = rows = 0
        for key, build in SECTIONS[section]():
            if f'{section}|{key}' in done:
                skipped += 1
                continue
            rows += write_batch(section, key, build())
            ran += 1
            if ran % 20 == 0:
                print(f'[{section}] {ran} batches, {rows:,} rows', flush=True)
        print(f'[{section}] finished: {ran} new batches ({rows:,} rows), {skipped} already done', flush=True)
    sys.exit(0 if verify() else 1)


if __name__ == '__main__':
    main()
