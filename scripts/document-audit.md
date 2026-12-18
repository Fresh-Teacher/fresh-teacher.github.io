# Full library document audit

This is an **offline command-line tool**, not a page in the app. It needs internet access while checking files. It never uploads, deletes, or edits catalog files. Movies, songs and artwork are outside this document audit.

## Run

From a local copy of this repository, with Python 3 installed (no extra packages):

```sh
python3 scripts/audit-library-documents.py --output ./document-audit --inventory-only
python3 scripts/audit-library-documents.py --output ./document-audit --workers 4
```

Expect hours for a full scan, depending on rate limits and missing sources. Keep your computer awake. Start with `--limit 20` for a smoke test. To continue an interrupted or limited scan:

```sh
python3 scripts/audit-library-documents.py --output ./document-audit --resume
```

Every completed record is flushed to `checkpoint.jsonl`. Reports refresh after each small batch. Resume reuses earlier results; use a **new output directory** to recheck them on a later day. Do not run multiple processes writing to the same directory. The checkpoint and inventory contain original URLs; keep reports private if sharing is not intended.

Options: `--timeout 12`, `--attempts 3` (minimum 2), `--interval 0.25` (per-host request spacing), `--workers 4` (maximum 16), `--root /path/to/repository`. Reduce workers and increase interval if Cloudflare or providers rate-limit requests. Retry-After seconds are respected up to 60 seconds per retry; unresolved rate limits stay under review.

## Reports

- `catalog-inventory.json`: every unique `pdfUrl` found recursively in bundled catalogs, with all catalog file names and JSON pointers. Includes original document shards, integrated overlays and new-document catalogs; excludes YouTube entries. Duplicate URLs are checked once.
- `summary.json`: actual catalog total, checked and pending counts, completeness and classification totals. Only compare the final totals when `complete` is true.
- `audit.csv` / `audit.json`: all results, exact Cloudflare object keys and source locations.
- `reupload.csv` / `reupload.json`: Cloudflare repeatedly returns 404/410 and source file bytes are retrievable. Use `object_key` as the destination for a separate upload process.
- `prune_candidate.csv` / `prune_candidate.json`: both destinations repeatedly return 404/410. **Review and recheck on another day before removing**; a provider can return misleading 404s or a temporary deletion. This tool never prunes automatically.
- `manual_review.csv` / `manual_review.json`: CAPTCHA/HTML, permissions, empty responses, rate limits, timeouts, network errors, ambiguous or server failures. Never treat these as dead documents.
- `unsupported_source.csv` / `unsupported_source.json`: catalog links outside the app's migration allowlist. These are not confirmed dead and require mapping review.

Requests use a small ranged GET and read at most 4 KiB, even when the server ignores Range. This checks accessible file bytes, **not full-file integrity, PDF passwords, or every page**. Google links are checked using download/export addresses, not HTML preview pages. Catalog URLs remain unchanged when hashing, preserving existing migration keys.

This tool counts Cloudflare availability **for library documents**, not the total contents of your R2 bucket. Bucket object totals can include unrelated files and cannot prove a one-to-one catalog match. A previous small sample cannot establish the full migration success rate. No Cloudflare credentials are required for public-file checks.

## Tests

```sh
python3 -m unittest discover -s src/test -p 'test_document_audit.py'
```
