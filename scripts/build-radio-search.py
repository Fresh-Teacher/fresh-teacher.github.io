"""Rebuild bounded, complete song search files from the existing public catalog."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'public/data/music-catalog'
manifest = json.loads((root / 'search-manifest.json').read_text())
artists = {}
songs = {}
for key, shard in manifest.items():
    for page in range(1, shard['pages'] + 1):
        rows = json.loads((root / f"search/{shard['key']}-{page}.json").read_text())
        for row in rows:
            if key.startswith('a-'):
                artists[row['id']] = row
            else:
                songs[(row['artistId'], row['id'])] = row

for song in songs.values():
    if song['artistId'] not in artists:
        artist_id = song['artistId']
        raw_path = root / f'artists/{artist_id}.json'
        raw = json.loads(raw_path.read_text()) if raw_path.exists() else {}
        artists[artist_id] = {'id': artist_id, 'name': song['artist'], 'sourceSlug': artist_id,
                              'trackCount': len(raw.get('tracks', [])), 'data': f'artists/{artist_id}.json',
                              'imageUrl': raw.get('artist', {}).get('image_url', '')}

# Include titles the old three-letter index could never represent, such as "In My".
for artist_id, artist in artists.items():
    raw_path = root / f'artists/{artist_id}.json'
    if not raw_path.exists():
        continue
    raw = json.loads(raw_path.read_text())
    for number, track in enumerate(raw.get('tracks', [])):
        song_id = f"{track.get('song_id', number)}-{number}"
        songs[(artist_id, song_id)] = {'id': song_id, 'title': track.get('title') or 'Untitled',
                                       'artist': artist['name'], 'artistId': artist_id}

buckets = [{'artists': [], 'songs': []} for _ in range(8)]
locations = {}
for number, (artist_id, artist) in enumerate(sorted(artists.items())):
    bucket = number % 8
    locations[artist_id] = (bucket, len(buckets[bucket]['artists']))
    buckets[bucket]['artists'].append(artist)
for song in songs.values():
    if song['artistId'] not in locations:
        raise ValueError(f"Song artist absent: {song['artistId']}")
    bucket, artist = locations[song['artistId']]
    buckets[bucket]['songs'].append([song['id'], song['title'], artist])
for number, bucket in enumerate(buckets):
    (root / f'smart-search-{number}.json').write_text(json.dumps(bucket, ensure_ascii=False, separators=(',', ':')))
print(f"Indexed {len(songs)} songs and {len(artists)} artists in eight bounded search files.")