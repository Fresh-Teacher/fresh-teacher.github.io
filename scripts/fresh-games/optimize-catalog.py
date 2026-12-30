#!/usr/bin/env python3
"""Keeps the Fresh Games catalog files small for visitors on costly mobile data.

Run from the project root after the catalog changes. It is safe to run again.
- Keeps existing public MacVG cover URLs when no project-owned compressed copy exists.
- Uses project-owned compressed copies, when present, instead of provider pictures.
- Splits game details into 2,048 small files (gameShardKey in src/lib/games/catalog-shared.ts).
- Writes the compact search list (decodeSearchEntry in the same file).
"""
import json, re, unicodedata
from pathlib import Path

DATA = Path("public/fresh-games/data")
COVERS = Path("src/assets/games/covers")
SHARDS = 2048
GM_COVER = re.compile(r"^https://img\.gamemonetize\.com/([a-z0-9]+)/512x384\.jpg$")


def shard_key(slug: str) -> str:
    h = 0x811C9DC5
    for ch in slug:
        h = ((h ^ ord(ch)) * 0x01000193) & 0xFFFFFFFF
    return format(h % SHARDS, "03x")


def slugify(value: str) -> str:
    value = "".join(c for c in unicodedata.normalize("NFKD", value) if not 0x300 <= ord(c) <= 0x36F)
    value = re.sub(r"[^a-z0-9]+", "-", value.lower().replace("&", " and ")).strip("-")
    return value[:100]


def dump(path: Path, value) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


covers = {p.name.removesuffix(".webp.asset.json"): json.loads(p.read_text())["url"] for p in COVERS.glob("*.asset.json")}


def cover(slug: str, current):
    return covers.get(slug, current)


# Game details: gather every game, then write the small files.
games = {}
old_files = sorted((DATA / "games").glob("*.json"))
for path in old_files:
    games.update(json.loads(path.read_text(encoding="utf-8")))
buckets = {}
for slug, game in games.items():
    game["thumbnail"] = cover(slug, game.get("thumbnail"))
    buckets.setdefault(shard_key(slug), {})[slug] = game
for path in old_files:
    path.unlink()
for key, bucket in buckets.items():
    dump(DATA / "games" / f"{key}.json", bucket)

# Browse pages.
for path in (DATA / "catalog" / "browse").rglob("*.json"):
    page = json.loads(path.read_text(encoding="utf-8"))
    for item in page["items"]:
        item["thumbnail"] = cover(item["slug"], item.get("thumbnail"))
    dump(path, page)

# Search list, in its existing order (ties between equal titles keep that order).
legacy = DATA / "catalog" / "search-index.json"
compact = DATA / "catalog" / "search.json"
if legacy.exists():
    entries = json.loads(legacy.read_text(encoding="utf-8"))
else:
    old = json.loads(compact.read_text(encoding="utf-8"))
    entries = []
    for entry in old["games"]:
        title, category, thumb = entry[0], old["categories"][entry[1]], entry[2]
        if thumb and re.fullmatch(r"[a-z0-9]+", thumb):
            thumb = f"https://img.gamemonetize.com/{thumb}/512x384.jpg"
        entries.append([entry[3] if len(entry) > 3 else slugify(title), title, category, thumb])
categories = sorted({entry[2] for entry in entries})
rows = []
for slug, title, category, thumb in entries:
    thumb = cover(slug, thumb) or ""
    match = GM_COVER.match(thumb)
    row = [title, categories.index(category), match.group(1) if match else thumb]
    if slugify(title) != slug:
        row.append(slug)
    rows.append(row)
dump(compact, {"categories": categories, "games": rows})
if legacy.exists():
    legacy.unlink()
print(f"{len(games)} games in {len(buckets)} detail files, {len(rows)} search rows, {len(covers)} local covers")
