"""English movie import through the account's member pages (displayvideos2/downloadvideo2).

Usage: python scripts/import_mobifliks_english_member.py --session-file PATH --cache DIR
Only links whose HEAD (200, MP4/octet-stream, >10 MiB) and first bytes (ftyp) check out are merged.
The session value is read from a private file and never printed.
"""
import argparse, json, re, threading
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse
import requests
from bs4 import BeautifulSoup
from import_mobifliks_luganda import parse_english_name, save_json, ACCEPTED_MIMES

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://www.mobifliks.com"
UA = {"User-Agent": "Mozilla/5.0 FreshFlix-Catalog-Migration/1.0"}
CATALOG = Path("src/data/freshflix/non-translated-movies.json")
local = threading.local()


def normalize_member_link(candidate):
    url = urlparse(unescape(candidate).strip())
    if (url.scheme != "https" or url.hostname not in {"mobifliks.com", "www.mobifliks.com"}
            or url.path != "/downloadmp4.php" or url.username or url.password or url.port):
        return None
    file = parse_qs(url.query).get("file", [""])[0]
    if (not file.lower().endswith(".mp4") or ".." in file or "/" in file or "\\" in file
            or any(ord(c) < 32 for c in file)):
        return None
    return "https://mobifliks.com/downloadmp4.php?file=" + quote(file, safe="")


def extract_member_link(html):
    for a in BeautifulSoup(html, "html.parser").select('a[href*="downloadmp4.php"]'):
        link = normalize_member_link(a["href"])
        if link:
            return link
    return None


def validate(href):
    try:
        with requests.head(href, timeout=(10, 30), allow_redirects=False) as head:
            mime = head.headers.get("Content-Type", "").split(";")[0].strip().lower()
            size = int(head.headers.get("Content-Length") or 0)
            if head.status_code != 200 or mime not in ACCEPTED_MIMES or size <= 10 * 1024 * 1024:
                return {"verified": False, "http_status": head.status_code}
        with requests.get(href, headers={"Range": "bytes=0-4095"}, timeout=(10, 30), stream=True) as r:
            data = next(r.iter_content(4096), b"")
            return {"verified": r.status_code in (200, 206) and data[4:8] == b"ftyp", "size_bytes": size}
    except (requests.RequestException, ValueError):
        return {"verified": False, "reason": "request_failed"}


def merge(existing, rows):
    out = [dict(e) for e in existing]
    seen = {e["href"] for e in out}
    keys = {(re.sub(r"[^a-z0-9]", "", e["title"].casefold()), e["year"]) for e in out}
    added = 0
    for row in rows:
        if not (row.get("verified") and row.get("title") and row.get("year") and row.get("href")):
            continue
        key = (re.sub(r"[^a-z0-9]", "", row["title"].casefold()), row["year"])
        if row["href"] in seen or key in keys:
            continue
        out.append({"title": row["title"], "year": row["year"], "href": row["href"],
                    "thumbnail": row.get("thumbnail")})
        seen.add(row["href"]); keys.add(key); added += 1
    return out, added


def get(url):
    if not hasattr(local, "s"):
        local.s = requests.Session()
        local.s.cookies.set("PHPSESSID", local.cookie, domain="www.mobifliks.com", path="/")
    for _ in range(3):
        try:
            r = local.s.get(url, headers=UA, timeout=30)
            if r.ok:
                return r.text
        except requests.RequestException:
            pass
    return None


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--session-file", required=True)
    p.add_argument("--cache", type=Path, required=True)
    p.add_argument("--workers", type=int, default=5)
    a = p.parse_args()
    cookie = Path(a.session_file).read_text().strip().split("=")[-1]
    a.cache.mkdir(parents=True, exist_ok=True)
    known = {}
    for f in (ROOT / ".site-import/catalog-source/english/cache").glob("category-2-listing-*.json"):
        for m in json.loads(f.read_text())["movies"]:
            known[m["vid_id"]] = m
    ids, page = {}, 1
    local.cookie = cookie
    while True:
        html = get(f"{ORIGIN}/displayvideos2.php?cat_id=2&page={page}")
        found = []
        if html:
            for el in BeautifulSoup(html, "html.parser").select('a[href*="vid_id="]'):
                q = parse_qs(urlparse(unescape(el["href"])).query)
                if q.get("cat_id", ["2"])[0] == "2" and q.get("vid_id"):
                    found.append(int(q["vid_id"][0]))
                    name = q.get("vid_name", [None])[0]
                    if name: ids.setdefault(int(q["vid_id"][0]), name)
                    else: ids.setdefault(int(q["vid_id"][0]), None)
        if not found:
            break
        page += 1
        if page > 40:
            break
    print("Listed", len(ids), "pages", page - 1, flush=True)

    def work(vid):
        cache = a.cache / f"{vid}.json"
        if cache.exists():
            return json.loads(cache.read_text())
        local.cookie = cookie
        meta = known.get(vid) or {}
        parsed = parse_english_name(ids.get(vid) or meta.get("release_name", "") or "") or {}
        row = {"vid_id": vid, "title": meta.get("title") or parsed.get("title"),
               "year": meta.get("year") or parsed.get("year"), "thumbnail": meta.get("source_poster")}
        html = get(f"{ORIGIN}/downloadvideo2.php?vid_id={vid}&cat_id=2")
        row["href"] = extract_member_link(html) if html else None
        if html and not row["thumbnail"]:
            og = re.search(r'og:image" content="([^"]+)', html)
            row["thumbnail"] = og[1] if og else None
        if html and not (row["title"] and row["year"]):
            og = re.search(r'og:title" content="([^"]+)', html)
            parsed = parse_english_name(unescape(og[1])) if og else None
            if parsed: row.update(parsed)
        row.update(validate(row["href"]) if row["href"] else {"verified": False, "reason": "no_link"})
        save_json(cache, row)
        return row

    rows = []
    with ThreadPoolExecutor(a.workers) as pool:
        for n, row in enumerate(pool.map(work, sorted(ids, reverse=True)), 1):
            rows.append(row)
            if n % 50 == 0: print("Checked", n, flush=True)
    catalog = ROOT / CATALOG
    merged, added = merge(json.loads(catalog.read_text()), rows)
    merged.sort(key=lambda e: (-e["year"], e["title"]))
    save_json(catalog, merged)
    verified = sum(1 for r in rows if r.get("verified"))
    save_json(a.cache / "report.json", {"listed": len(ids), "verified": verified, "added": added,
              "no_link": sum(1 for r in rows if r.get("reason") == "no_link")})
    print(json.dumps({"listed": len(ids), "verified": verified, "added": added, "total": len(merged)}))


if __name__ == "__main__":
    main()
