"""Offline, resumable Luganda-category import; never put transaction URLs in source.

Requires requests and beautifulsoup4. Run with --help for options.
Transaction template files are private temporary inputs and never appear in output.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html import unescape
import json
from pathlib import Path
import re
import time
from urllib.parse import parse_qs, urlencode, urljoin, urlparse, urlunparse, quote, unquote

import requests
from bs4 import BeautifulSoup

ORIGIN = "https://www.mobifliks.com"
CATEGORY = "Luganda Translated Movies"
ROOT = Path(__file__).resolve().parents[1]


def fetch(url):
    for attempt in range(4):
        try:
            response = requests.get(url, timeout=(10, 30), headers={"User-Agent": "FreshFlix-Catalog-Migration/1.0"})
            response.raise_for_status()
            return response.text
        except requests.RequestException:
            if attempt == 3:
                # Deliberately omit URLs: transaction query parameters are private.
                raise RuntimeError("Origin request failed after four attempts") from None
            time.sleep(2 ** attempt)


def parse_name(name):
    match = re.match(r"^(.*?)\s*\(([^)]*)", name, re.I)
    if not match:
        return None
    title, suffix = match.groups()
    year_match = re.search(r"\b((?:19|20)\d{2})\b", suffix)
    if not year_match:
        return None
    year = year_match[1]
    suffix = re.sub(r"\b(?:19|20)\d{2}\b", "", suffix)
    suffix += name[match.end():]
    translator = re.search(r"\bvj\s*([a-z0-9. ]+?)(?=\s*(?:[-·)]|Luganda|$))", suffix, re.I)
    vj = "Luganda Translated"
    if translator:
        translator_name = re.sub(r"\s+", " ", translator[1].strip()).title()
        if translator_name:
            vj = "VJ " + translator_name
        vj = re.sub(r"Ice[. ]*P\b", "Ice P", vj, flags=re.I)
    elif re.search(r"\bice[. ]*p\b", suffix, re.I):
        vj = "VJ Ice P"
    return {"title": title.strip().rstrip("-").strip(), "year": int(year), "vj": vj}


def parse_english_name(name):
    """Normalize source language labels, but never invent a title or year."""
    if re.search(r"\b(?:luganda|vj)\b", name, re.I):
        return None
    year_match = re.search(r"\b((?:19|20)\d{2})\b", name)
    if not year_match:
        return None
    title = name[:year_match.start()]
    title = re.sub(r"\b(?:HD|English|Englsih|Engllish)\b", "", title, flags=re.I)
    title = re.sub(r"\s+", " ", title).strip(" ()-=·")
    if not title:
        return None
    return {"title": title, "year": int(year_match[1])}


def parse_listing(html, page, category_id=4):
    soup = BeautifulSoup(html, "html.parser")
    grid = soup.select_one("section.section.background-white")
    if grid is None:
        raise ValueError("Expected category grid is missing; refusing to treat a broken page as the end")
    movies = {}
    for anchor in grid.select('a[href*="vid_id="]'):
        href = urljoin(ORIGIN, anchor.get("href", ""))
        params = parse_qs(urlparse(href).query)
        if params.get("cat_id") != [str(category_id)]:
            continue
        vid = params.get("vid_id", [""])[0]
        if not vid.isdecimal():
            continue
        name = params.get("vid_name", [anchor.get_text(" ", strip=True)])[0]
        metadata = (parse_english_name if category_id == 2 else parse_name)(name)
        card = anchor.find_parent("div", class_="margin-m-bottom")
        image = card.find("img") if card else None
        movies[vid] = {
            "vid_id": int(vid), "category_id": category_id, "source_page": page,
            "release_name": name, "movie_page": ORIGIN + "/downloadvideo.php?" + urlencode({"vid_id": vid, "cat_id": category_id}),
            "source_poster": urljoin(ORIGIN, image.get("src", "")) if image else None,
            **(metadata or {}), "status": "pending" if metadata else "unparsed_metadata",
        }
    next_pages = []
    for anchor in soup.select('a[href*="page="]'):
        target = urlparse(urljoin(ORIGIN + "/displayvideos.php", anchor["href"]))
        params = parse_qs(target.query)
        if target.hostname != "www.mobifliks.com" or target.path != "/displayvideos.php" or params.get("cat_id") != [str(category_id)]:
            continue
        p = params.get("page", [""])[0]
        if p.isdecimal() and int(p) > page:
            next_pages.append(int(p))
    return list(movies.values()), min(next_pages) if next_pages else None


def extract_download(html, directory="luganda"):
    soup = BeautifulSoup(html, "html.parser")
    candidates = [a["href"] for a in soup.select('a[href*="downloadmp4.php"]')]
    candidates += re.findall(r'''\bfile\s*:\s*["']([^"']+)["']''', html)
    for candidate in candidates:
        href = normalize_download(unescape(candidate).replace(r"\/", "/"), directory)
        if href:
            return href
    return None


def normalize_download(candidate, directory="luganda"):
    url = urlparse(candidate)
    if (url.scheme != "https" or url.hostname not in {"mobifliks.info", "www.mobifliks.info"}
            or url.path != "/downloadmp4.php" or url.username or url.password or url.port):
        return None
    file = parse_qs(url.query).get("file", [""])[0]
    if (not file.startswith(directory + "/") or not file.lower().endswith(".mp4")
            or ".." in file or "\\" in file or any(ord(c) < 32 for c in file)):
        return None
    return "https://mobifliks.info/downloadmp4.php?file=" + quote(file, safe="/")


# Mobifliks serves genuine MP4s as application/octet-stream; byte signature still decides.
ACCEPTED_MIMES = ("video/mp4", "application/octet-stream")
CACHE_VERSION = 4


def validate_stream(href, directory="luganda"):
    """Require valid HEAD metadata and MP4 bytes, without downloading the movie."""
    if not normalize_download(href, directory):
        return {"verified": False, "reason": "invalid_stream_url"}
    try:
        with requests.head(href, timeout=(10, 30), allow_redirects=False) as head:
            mime = head.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
            try:
                size = int(head.headers.get("Content-Length", "0"))
            except (TypeError, ValueError):
                size = 0
            if head.status_code != 200 or mime not in ACCEPTED_MIMES or size <= 10 * 1024 * 1024:
                return {"verified": False, "reason": "invalid_head_metadata",
                        "http_status": head.status_code, "mime": mime, "size_bytes": size}
        with requests.get(href, headers={"Range": "bytes=0-4095"},
                          timeout=(10, 30), stream=True, allow_redirects=False) as response:
            data = next(response.iter_content(4096), b"")
            verified = response.status_code in (200, 206) and data[4:8] == b"ftyp"
            return {"verified": verified, "http_status": response.status_code,
                    "mime": mime, "size_bytes": size,
                    "reason": "mp4_signature" if verified else "not_mp4_bytes"}
    except requests.RequestException:
        return {"verified": False, "reason": "stream_request_failed"}


def stream_key(href):
    parsed = urlparse(href)
    file = parse_qs(parsed.query).get("file", [""])[0]
    return unquote(file) if file else href


def canonical_key(row):
    clean = lambda value: re.sub(r"[^a-z0-9]+", "", str(value).casefold())
    # Multi-file releases must keep their distinct parts, even with identical titles.
    part = re.search(r"(?:part|pt|cd|disc)[ _.-]*(\d+)", stream_key(row.get("href", "")), re.I)
    return (clean(row.get("title", "")), row.get("year"), clean(row.get("vj", "")),
            part[1] if part else "")


def merge_catalog(existing, rows, category_id=4, directory="luganda"):
    merged = [dict(item) for item in existing]
    seen = {stream_key(item["href"]) for item in merged}
    titles = {canonical_key(item) for item in merged}
    added = 0
    for row in rows:
        if (row.get("status") != "resolved" or not row.get("validation", {}).get("verified")
                or not normalize_download(row.get("href", ""), directory)
                or not all(row.get(k) for k in (("title", "year") if category_id == 2 else ("title", "year", "vj")))):
            row["merge_status"] = "needs_review"
            continue
        key = stream_key(row["href"])
        if key in seen:
            row["merge_status"] = "existing_stream"
            continue
        title_key = canonical_key(row)
        if title_key in titles:
            row["merge_status"] = "existing_title_year_vj"
            continue
        # Keep exact filenames/parts and different VJ releases; don't guess filenames.
        fields = ("title", "year", "href") if category_id == 2 else ("title", "year", "vj", "href")
        merged.append({k: row[k] for k in fields} | {"thumbnail": row.get("source_poster")})
        seen.add(key)
        titles.add(title_key)
        row["merge_status"] = "added"
        added += 1
    return merged, added


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(path)


def download_export(rows):
    """Export exact extracted links for review, not automatic player approval."""
    return [{key: row.get(key) for key in
             ("vid_id", "release_name", "title", "year", "vj", "source_page",
              "href", "status", "validation", "merge_status")} for row in rows]


def main(category_id=4):
    category = "English Movies" if category_id == 2 else CATEGORY
    directory = "english" if category_id == 2 else "luganda"
    parse_metadata = parse_english_name if category_id == 2 else parse_name
    metadata_fields = ("title", "year") if category_id == 2 else ("title", "year", "vj")
    # Separate category and acceptance versions: never reuse another category's approvals.
    cache_version = f"english-{CACHE_VERSION}-1" if category_id == 2 else CACHE_VERSION
    parser = argparse.ArgumentParser(description=f"Offline, resumable {category} import with metadata and MP4 byte validation.")
    parser.add_argument("--review", type=Path, required=True)
    parser.add_argument("--links-output", type=Path, help="Export every discovered release with its exact link and verification status")
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--transaction-template-file", type=Path)
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--merge", action="store_true")
    parser.add_argument("--listing-only", action="store_true", help="Discover catalog without resolving movie pages")
    parser.add_argument("--retry-failed", action="store_true", help="Retry cached unresolved movie pages")
    args = parser.parse_args()
    if not 1 <= args.workers <= 5:
        parser.error("workers must be between 1 and 5")
    if args.merge and args.listing_only:
        parser.error("listing-only cannot merge unverified releases")
    args.cache.mkdir(parents=True, exist_ok=True)
    template = args.transaction_template_file.read_text().strip() if args.transaction_template_file else None
    if template:
        target = urlparse(template)
        if target.scheme != "https" or target.hostname != "www.mobifliks.com" or target.path != "/downloadmovie.php":
            parser.error("template must be the HTTPS movie page on www.mobifliks.com")
    rows, seen_ids, fingerprints = [], set(), set()
    page, pages = 1, []
    while True:
        cache = args.cache / (f"category-2-listing-{page}.json" if category_id == 2 else f"listing-{page}.json")
        if cache.exists():
            payload = json.loads(cache.read_text())
            found, next_page = payload["movies"], payload["next_page"]
        else:
            url = ORIGIN + "/displayvideos.php?" + urlencode({"page": page, "cat_id": category_id, "category": category})
            found, next_page = parse_listing(fetch(url), page, category_id)
            save_json(cache, {"movies": found, "next_page": next_page})
            time.sleep(0.2)
        # Reparse cached listing names when importer normalization improves.
        for row in found:
            metadata = parse_metadata(row["release_name"])
            row.update(metadata or {})
            row["status"] = "pending" if metadata else "unparsed_metadata"
        if not found:
            break
        fingerprint = tuple(sorted(row["vid_id"] for row in found))
        if fingerprint in fingerprints:
            raise RuntimeError("Pagination repeated a page; stopped without merging an incomplete crawl")
        fingerprints.add(fingerprint)
        for row in found:
            if row["vid_id"] not in seen_ids:
                seen_ids.add(row["vid_id"])
                rows.append(row)
        pages.append(page)
        print(f"Page {page}: {len(found)} category releases; {len(rows)} unique IDs", flush=True)
        # Probe consecutive pages through the first empty grid, regardless of next-link markup.
        page += 1
        if page > 1000:
            raise RuntimeError("Pagination exceeded safety limit")

    def resolve(row):
        cache = args.cache / (f"category-2-movie-{row['vid_id']}.json" if category_id == 2 else f"movie-{row['vid_id']}.json")
        if cache.exists():
            cached = json.loads(cache.read_text())
            if cached.get("cache_version") == cache_version and not (args.retry_failed and cached.get("status") != "resolved"):
                return row | cached
        if template:
            parts = urlparse(template)
            params = parse_qs(parts.query, keep_blank_values=True)
            params["vid_id"] = [str(row["vid_id"])]
            url = urlunparse(parts._replace(query=urlencode(params, doseq=True)))
        else:
            url = ORIGIN + "/downloadmovie.php?" + urlencode({"vid_id": row["vid_id"]})
        try:
            html = fetch(url)
            soup = BeautifulSoup(html, "html.parser")
            title = soup.select_one('meta[property="og:title"]')
            actual = parse_metadata(title.get("content", "")) if title else None
            href = extract_download(html, directory)
            result = {"actual_metadata": actual, "href": href}
            if not actual or not all(row.get(k) for k in metadata_fields):
                result["status"] = "unparsed_metadata"
            elif canonical_key(actual) != canonical_key({k: row[k] for k in metadata_fields}):
                result["status"] = "metadata_mismatch"
            elif not href:
                result["status"] = "no_download_link"
            else:
                result["validation"] = validate_stream(href, directory)
                result["status"] = "resolved" if result["validation"]["verified"] else "stream_unverified"
        except RuntimeError:
            result = {"status": "fetch_failed"}
        result["cache_version"] = cache_version
        save_json(cache, result)
        time.sleep(0.1)
        return row | result

    report = {"collected_at": datetime.now(timezone.utc).isoformat(), "category_id": category_id,
              "category": category, "pages": pages, "empty_stop_page": page,
              "unique_ids": len(rows), "movies": rows, "discovery_complete": True,
              "resolution_complete": False}
    save_json(args.review, report)
    if args.listing_only:
        resolved = [row | {"status": "awaiting_transaction_template"} for row in rows]
    else:
      with ThreadPoolExecutor(max_workers=args.workers) as executor:
        resolved = []
        for row in executor.map(resolve, rows):
            resolved.append(row)
            if len(resolved) % 100 == 0:
                print(f"Resolved {len(resolved)}/{len(rows)} movie pages", flush=True)
                report["movies"] = resolved + rows[len(resolved):]
                save_json(args.review, report)
    report["movies"] = resolved
    report["resolution_complete"] = not args.listing_only and len(resolved) == len(rows)
    catalog_path = ROOT / "src/data/freshflix" / ("non-translated-movies.json" if category_id == 2 else "luganda-movies.json")
    existing = json.loads(catalog_path.read_text())
    merged, added = merge_catalog(existing, resolved, category_id, directory)
    report["summary"] = {"existing_entries": len(existing), "added_entries": added,
                         "merged_entries": len(merged), "resolved_links": sum(r["status"] == "resolved" for r in resolved),
                         "extracted_links": sum(bool(r.get("href")) for r in resolved),
                         "missing_links": sum(not r.get("href") for r in resolved),
                         "needs_review": sum(r["status"] != "resolved" for r in resolved), "merged": args.merge}
    report["summary"]["status_counts"] = dict(Counter(r["status"] for r in resolved))
    report["summary"]["merge_status_counts"] = dict(Counter(r.get("merge_status") for r in resolved))
    save_json(args.review, report)
    if args.links_output:
        save_json(args.links_output, download_export(resolved))
    if args.merge and added:
        save_json(catalog_path, merged)
    print(json.dumps(report["summary"], indent=2), flush=True)


if __name__ == "__main__":
    main()