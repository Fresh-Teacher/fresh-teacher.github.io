"""Recover remaining Luganda (cat 4) and cartoon (cat 5) releases via the member pages.

Logged-in accounts see the exact file link on downloadvideo2.php, so no filename guessing
is needed. Release names are cleaned with fuzzy fixes (VJ typos, missing years); a missing
year is taken from the file name, then TMDB. Every link must pass the MP4 validation.
"""
import argparse, json, os, re, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlsplit, parse_qs
import requests
from import_mobifliks_luganda import ROOT, canonical_key, save_json, stream_key, validate_stream
from import_mobifliks_patterns import ANIMATION, CATS, listing

ORIGIN = "https://www.mobifliks.com"
VJ_FIXES = {"junoir": "Junior", "junio": "Junior", "unce t": "Uncle T", "uncle t": "Uncle T",
            "icep": "Ice P", "ice p": "Ice P", "ice. p": "Ice P", "emmy": "Emmy", "ulio": "Ulio",
            "mosco": "Mosco", "muba": "Muba", "soul": "Soul", "jingo": "Jingo", "kevo": "Kevo"}
LINK = re.compile(r"https://(?:www\.)?mobifliks\.(?:info|com)/downloadmp4\.php\?file=[^\"'<>]+?\.mp4", re.I)
local = threading.local()


def clean_vj(raw):
    raw = re.sub(r"\s+", " ", re.sub(r"^v\s*j\s*", "", raw.strip(), flags=re.I)).strip(" .-")
    return "VJ " + VJ_FIXES.get(raw.lower(), raw.title()) if raw else ""


def fuzzy_name(name):
    """Return title/year/vj from a release name, tolerating typos and missing years."""
    name = re.sub(r"\b(?:lugnada|lugand|lugana)\b", "Luganda", name, flags=re.I)
    m = re.match(r"^(.*)\(([^()]*)\)\s*$", name.strip())
    title, suffix = (m[1], m[2]) if m else (name, "")
    year = re.search(r"\b((?:19|20)\d{2})\b", suffix)
    parts = [p.strip() for p in re.split(r"\s+-\s+|-", re.sub(r"\b(?:19|20)\d{2}\b", "", suffix))]
    parts = [p for p in parts if p and p.lower() != "luganda"]
    vj = clean_vj(parts[0]) if parts else ""
    return {"title": title.strip().rstrip("-").strip(), "year": int(year[1]) if year else None, "vj": vj}


def session(cookie):
    if not hasattr(local, "s"):
        local.s = requests.Session(); local.s.cookies.set("PHPSESSID", cookie)
    return local.s


def member_link(html):
    for raw in LINK.findall(html.replace("&amp;", "&")):
        u = urlsplit(raw); f = parse_qs(u.query).get("file", [""])[0]
        if ".." in f or not f.lower().endswith(".mp4"):
            continue
        return f"{u.scheme}://{u.netloc}{u.path}?file=" + quote(f, safe="/")
    return None


def tmdb_year(title):
    key = os.environ.get("TMDB_API_KEY")
    if not key:
        return None
    try:
        r = requests.get("https://api.themoviedb.org/3/search/movie",
                         params={"api_key": key, "query": title}, timeout=20).json()
        d = (r.get("results") or [{}])[0].get("release_date") or ""
        return int(d[:4]) if d[:4].isdigit() else None
    except Exception:
        return None


def resolve(row, cookie, cache):
    f = cache / f"vid-{row['vid_id']}.json"
    if f.exists():
        return json.loads(f.read_text())
    meta = fuzzy_name(row["release_name"]); out = row | meta | {"status": "no_link"}
    try:
        html = session(cookie).get(f"{ORIGIN}/downloadvideo2.php?vid_id={row['vid_id']}&cat_id={row['category_id']}", timeout=60).text
    except requests.RequestException:
        return out | {"status": "request_failed"}
    href = member_link(html)
    if href:
        file = parse_qs(urlsplit(href).query)["file"][0]
        if not meta["vj"]:
            v = re.search(r"\bby\s+(Vj\s+[^-]+?)\s*(?:-|\.mp4)", file, re.I); meta["vj"] = clean_vj(v[1]) if v else ""
        if meta["year"] is None:
            meta["year"] = tmdb_year(meta["title"])
        ok = validate_stream(href)["verified"]
        out = row | meta | {"href": href, "status": "resolved" if ok and meta["year"] else ("no_year" if ok else "invalid_stream")}
    save_json(f, out)
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--session-file", required=True)
    p.add_argument("--listing-cache", type=Path, required=True)
    p.add_argument("--cache", type=Path, required=True)
    p.add_argument("--workers", type=int, default=3)
    a = p.parse_args(); a.cache.mkdir(parents=True, exist_ok=True)
    cookie = Path(a.session_file).read_text().strip()
    path = ROOT / "src/data/freshflix/luganda-movies.json"
    catalog = json.loads(path.read_text())
    streams = {stream_key(m["href"]) for m in catalog}
    keys = {canonical_key(m) for m in catalog}
    report = {}
    for cat in CATS:
        rows = listing(cat, a.listing_cache)
        todo = [r for r in rows if not (lambda m: m["year"] and canonical_key(m) in keys)(fuzzy_name(r["release_name"]))]
        with ThreadPoolExecutor(a.workers) as pool:
            done = list(pool.map(lambda r: resolve(r, cookie, a.cache), todo))
        added = 0
        for r in done:
            if r["status"] != "resolved":
                continue
            if stream_key(r["href"]) in streams or canonical_key(r) in keys:
                if cat == 5:
                    for m in catalog:
                        if stream_key(m["href"]) == stream_key(r["href"]) and ANIMATION not in m.setdefault("genreIds", []):
                            m["genreIds"].append(ANIMATION)
                continue
            entry = {"title": r["title"], "year": r["year"], "vj": r["vj"] or "Luganda Translated",
                     "href": r["href"], "thumbnail": r.get("source_poster")}
            if cat == 5:
                entry["genreIds"] = [ANIMATION]
            catalog.append(entry); streams.add(stream_key(r["href"])); keys.add(canonical_key(r)); added += 1
        statuses = {}
        for r in done:
            statuses[r["status"]] = statuses.get(r["status"], 0) + 1
        report[CATS[cat]] = {"listed": len(rows), "checked": len(todo), "added": added, "statuses": statuses,
                             "unresolved": [r["release_name"] for r in done if r["status"] != "resolved"]}
        print(CATS[cat], len(rows), len(todo), added, statuses, flush=True)
    save_json(path, catalog)
    save_json(a.cache / "report.json", report)


if __name__ == "__main__":
    main()
