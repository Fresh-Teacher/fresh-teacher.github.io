# English movie import

Category 2 was discovered from page 1 through the empty page 19: 1,099 unique releases across 18 nonempty pages.

`catalog-report.json` records discovery and the partial public movie-page audit. `download-links.json` is a separate review export, not the active playback catalog. No streams have been approved or added to `src/data/freshflix/non-translated-movies.json`. Public movie pages checked so far expose payment forms rather than exact MP4 links; resolution was stopped pending authorized access.

Resume with an authorized English movie download-page template stored in a private temporary text file:

```bash
PYTHONDONTWRITEBYTECODE=1 python scripts/import_mobifliks_english.py \
  --cache .site-import/catalog-source/english/cache \
  --review .site-import/catalog-source/english/catalog-report.json \
  --links-output .site-import/catalog-source/english/download-links.json \
  --transaction-template-file /tmp/authorized-mobifliks-template.txt \
  --retry-failed --workers 3 --merge
```

The template must be an HTTPS `/downloadmovie.php` page on `www.mobifliks.com` for access the caller is authorized to use. Do not commit it. The importer never guesses stream filenames or bypasses payment/member access. Confirm the actual English stream directory from the authorized source before expanding the directory allowlist; acceptance changes require a new cache version.

Only metadata-matched source links passing HEAD (200, MP4/octet-stream, more than 10 MiB) and range-request MP4 signature checks can enter the active catalog. These checks do not guarantee every codec/device will play the file or that the link will remain available.