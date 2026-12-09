"""Recover Luganda (cat 4) and cartoon (cat 5) releases without a paid account.

Mobifliks names translated files "<Title> by Vj <Name> - Mobifliks.com.mp4"; each guess
must pass the shared HEAD + MP4-byte validation before it is merged. Never guesses English.
"""
import json, re, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlencode
from import_mobifliks_luganda import (ORIGIN, ROOT, canonical_key, fetch, parse_listing,
                                      parse_name, save_json, stream_key, validate_stream)

CATS = {4: "Luganda Translated Movies", 5: "Cartoons and Animations"}
ANIMATION = 16  # TMDB genre id


def listing(cat, cache):
    rows, page = [], 1
    while page < 200:
        f = cache / f"cat-{cat}-page-{page}.json"
        if f.exists():
            found = json.loads(f.read_text())
        else:
            found, _ = parse_listing(fetch(ORIGIN + "/displayvideos.php?" + urlencode(
                {"page": page, "cat_id": cat, "category": CATS[cat]})), page, cat)
            save_json(f, found); time.sleep(0.2)
        if not found:
            break
        rows += found; page += 1
    return rows


def candidates(release, meta):
    vj = meta["vj"].removeprefix("VJ ").strip()
    base = re.split(r"\s*\(", release)[0].strip()
    titles = dict.fromkeys([base, meta["title"], re.sub(r"[:'!?,.&]", "", meta["title"]).strip(),
                            re.sub(r"\s+", " ", meta["title"].replace(":", " -")),
                            re.sub(r"\band\b", "&", meta["title"]), meta["title"].replace(":", ""),
                            meta["title"].title(), meta["title"].replace("&", "and")])
    vjs = dict.fromkeys([vj, vj.title(), vj.upper()])
    for t in titles:
        for v in vjs:
            for tail in (" - Mobifliks.com", "", " - Mobifliks"):
                yield f"luganda/{t} by Vj {v}{tail}.mp4"


def resolve(item):
    meta = parse_name(item["release_name"])
    if not meta or meta["vj"] == "Luganda Translated":
        return item | {"status": "unparsed"}
    for f in candidates(item["release_name"], meta):
        href = "https://mobifliks.info/downloadmp4.php?file=" + quote(f, safe="/")
        v = validate_stream(href)
        if v["verified"]:
            return item | meta | {"status": "resolved", "href": href}
    return item | meta | {"status": "not_found"}


def main():
    cache = Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True)
    path = ROOT / "src/data/freshflix/luganda-movies.json"
    catalog = json.loads(path.read_text())
    streams = {stream_key(m["href"]) for m in catalog}
    keys = {canonical_key(m) for m in catalog}
    report = {}
    for cat in CATS:
        rows = listing(cat, cache)
        todo = []
        for r in rows:
            meta = parse_name(r["release_name"])
            if meta and canonical_key(meta) in keys:
                # Already catalogued: tag cartoons with the animation genre.
                if cat == 5:
                    for m in catalog:
                        if canonical_key(m) == canonical_key(meta) and ANIMATION not in m.setdefault("genreIds", []):
                            m["genreIds"].append(ANIMATION)
                continue
            todo.append(r)
        with ThreadPoolExecutor(8) as pool:
            done = list(pool.map(resolve, todo))
        added = 0
        for r in done:
            if r["status"] != "resolved" or stream_key(r["href"]) in streams or canonical_key(r) in keys:
                continue
            entry = {"title": r["title"], "year": r["year"], "vj": r["vj"], "href": r["href"],
                     "thumbnail": r.get("source_poster")}
            if cat == 5:
                entry["genreIds"] = [ANIMATION]
            catalog.append(entry); streams.add(stream_key(r["href"])); keys.add(canonical_key(r)); added += 1
        report[CATS[cat]] = {"listed": len(rows), "missing": len(todo), "added": added,
                             "unresolved": [r["release_name"] for r in done if r["status"] != "resolved"]}
        print(CATS[cat], len(rows), len(todo), added, flush=True)
    save_json(path, catalog)
    save_json(cache / "report.json", report)


if __name__ == "__main__":
    main()
