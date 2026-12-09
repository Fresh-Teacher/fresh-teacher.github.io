#!/usr/bin/env python3
"""Download catalog movie artwork once and store optimized WebP copies in public/local-media/movies."""
from __future__ import annotations

import argparse, hashlib, io, json, sys, threading, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import requests
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CATALOGS = [ROOT / "src/data/freshflix/luganda-movies.json", ROOT / "src/data/freshflix/non-translated-movies.json"]
OUT = ROOT / "public/local-media/movies"
PUBLIC_PREFIX = "/local-media/movies"
FIELDS = {"poster": ("w500", 500), "backdrop": ("w1280", 1280), "thumbnail": (None, 500)}
MANIFEST = ROOT / "src/data/freshflix/baked-images.json"
_local = threading.local()


def source_url(value: str, tmdb_size: str | None) -> str | None:
    if value.startswith("https://") or value.startswith("http://"):
        return value
    if tmdb_size and value.startswith("/") and "/" not in value[1:]:
        return f"https://image.tmdb.org/t/p/{tmdb_size}{value}"
    return None


def session() -> requests.Session:
    if not hasattr(_local, "session"):
        _local.session = requests.Session()
        _local.session.headers["User-Agent"] = "FreshFlix image baker/1.0"
    return _local.session


def optimize(content: bytes, dest: Path, width: int, quality: int) -> None:
    with Image.open(io.BytesIO(content)) as image:
        image = ImageOps.exif_transpose(image).convert("RGB")
        if image.width > width:
            image = image.resize((width, max(1, round(image.height * width / image.width))), Image.Resampling.LANCZOS)
        tmp = dest.with_suffix(".tmp")
        image.save(tmp, "WEBP", quality=quality, method=6, exif=b"", icc_profile=b"")
        tmp.replace(dest)


def bake(url: str, kind: str, width: int, quality: int) -> tuple[str, str | None, str | None]:
    name = f"{kind}-{hashlib.sha1(url.encode()).hexdigest()[:20]}.webp"
    dest = OUT / name
    if dest.exists() and dest.stat().st_size:
        return url, f"{PUBLIC_PREFIX}/{name}", None
    for attempt in range(3):
        try:
            response = session().get(url, timeout=25)
            if response.status_code == 404:
                return url, None, "404"
            response.raise_for_status()
            optimize(response.content, dest, width, quality)
            return url, f"{PUBLIC_PREFIX}/{name}", None
        except Exception as error:  # report and keep the existing link
            last = f"{type(error).__name__}: {error}"[:180]
            if attempt < 2:
                time.sleep(1 + attempt)
    return url, None, last


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--workers", type=int, default=12)
    parser.add_argument("--quality", type=int, default=80)
    args = parser.parse_args()
    if not 1 <= args.workers <= 16 or not 1 <= args.quality <= 100 or args.limit < 0:
        parser.error("workers must be 1..16, quality 1..100, limit nonnegative")
    OUT.mkdir(parents=True, exist_ok=True)
    data = {path: json.loads(path.read_text()) for path in CATALOGS}
    jobs: dict[str, tuple[str, int]] = {}
    for rows in data.values():
        for row in rows:
            for field, (size, width) in FIELDS.items():
                value = row.get(field)
                url = source_url(value, size) if isinstance(value, str) else None
                if url:
                    jobs.setdefault(url, (field, width))
    items = list(jobs.items())[: args.limit or None]
    results: dict[str, str] = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    failures: dict[str, str] = {}
    with ThreadPoolExecutor(args.workers) as pool:
        futures = [pool.submit(bake, url, kind, width, args.quality) for url, (kind, width) in items]
        for done, future in enumerate(as_completed(futures), 1):
            url, local, error = future.result()
            if local: results[url] = local
            else: failures[url] = error or "unknown"
            if done % 250 == 0:
                MANIFEST.write_text(json.dumps(results, sort_keys=True, separators=(",", ":")) + "\n")
                print(f"{done}/{len(items)} processed, {len(failures)} failed", flush=True)
    MANIFEST.write_text(json.dumps(results, sort_keys=True, separators=(",", ":")) + "\n")
    changed = sum(source_url(row.get(field), size) in results for rows in data.values() for row in rows for field, (size, _) in FIELDS.items() if isinstance(row.get(field), str))
    report = ROOT / "scripts/movie-image-report.json"
    report.write_text(json.dumps({"unique": len(items), "saved": len(results), "localImageFields": changed, "bytes": sum(p.stat().st_size for p in OUT.glob("*.webp")), "failures": failures}, indent=2) + "\n")
    print(f"saved {len(results)} images; {changed} catalog fields use local copies; {len(failures)} kept remote")
    return 0


if __name__ == "__main__":
    sys.exit(main())
