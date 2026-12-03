# Offline movie metadata

Run from the repository root with Python, `requests` and `beautifulsoup4` installed:

```sh
python3 scripts/enrich_mobifliks.py
python3 scripts/enrich_tmdb.py
```

For a gap-filling pass that keeps existing plots, cast and artwork:

```sh
python3 scripts/enrich_mobifliks.py --missing-only
python3 scripts/enrich_tmdb.py --missing-only
```

This skips complete releases and requires a matching VJ for translated releases;
an otherwise matching page from another VJ is not silently substituted.
The TMDB gap pass preserves existing artwork, ratings and actor photos, filling
missing values only. Conflicting saved TMDB IDs require a reviewed override.

The completed gap pass is recorded in `scripts/metadata-enrichment-report.json`.
Of 1,152 film identities checked, 330 had usable TMDB matches and 822 remained
unmatched, with no request failures. Matches are not additions: only Lifeline
(2025) and Big Octopus (2020) gained new saved fields. The 95 original-language
releases remained unchanged; all 4,698 titles, years, VJs and playback links
were checked against the pre-pass catalogs and preserved. Remaining missing
fields are counted explicitly in the report. The new images retain TMDB URLs;
publishing baked copies to the external Assets repository is a separate workflow.

The first command indexes public Mobifliks movie categories, matches existing releases,
and reads plot, stars, director, genres and native artwork. The second reads
`TMDB_API_KEY` from the environment and deduplicates title/year across VJs and catalogs.
Neither changes movie titles, years, VJs or playback links, nor adds unrelated titles.
The public baseline does not require `MOBIFLIKS_SESSION`; existing member-only recovery
scripts still use that credential for their separate playback recovery work.

- Both commands update the existing JSON catalogs, checkpoint every 100 results, and
  support `--limit 50` for a sample, `--catalog PATH`, `--workers 1..5`, and `--cache PATH`.
- Caches default to `/tmp/freshflix-metadata/{mobifliks,tmdb}`. Supply a private durable
  cache directory on your own machine for resumption across restarts. Only parsed public
  metadata is cached; raw account HTML, cookies and payment URLs are never saved.
- Each worker pauses 250ms after successful requests. Retries are bounded; 429 responses
  respect `Retry-After`. This is pacing, not a claim that TMDB has a fixed 40/10s limit.
- TMDB accepts one unique normalized title/original-title match with a matching year
  (or one-year tolerance when no exact-year match exists). Uncertain matches are skipped.
  Review `report.json` in each cache; use `--overrides reviewed-matches.json` for verified
  localized titles, e.g. an object mapping `normalized title|2024` to the verified TMDB ID.
  `--retry-unmatched` retries cached misses; delete a cached result to refresh it.
- Mobifliks plot/director/genres/cast names survive TMDB enrichment. TMDB fills missing
  baseline fields, adds actor photos where names match, HD art, rating, vote count, runtime,
  and a YouTube trailer key. At most five cast members and compact image paths are stored.
- Local browsing/details read pre-baked metadata without TMDB requests. Remote search,
  discovery shelves and remote trailer pages retain their existing live API behavior.
  Saved trailer keys play directly on YouTube; no keys or member sessions ship in JSON.

## Reliability boundaries

Source pages can be missing, renamed, ambiguous or incomplete. Coverage reports count
each actual field rather than promise 100% completeness. Unmatched movies retain their
existing metadata and thumbnail; missing information is never invented. The JSON works
without metadata APIs, but externally hosted posters, actor photos, YouTube and movie
streams still need internet access. Movie artwork can be baked into local files as described below.

## Local movie artwork

```sh
python scripts/bake_movie_images.py --limit 20
python scripts/bake_movie_images.py --workers 12
python -m unittest discover -s scripts -p 'test_bake_movie_images.py'
```

The baker processes both movie catalogs, deduplicating identical image URLs across VJs.
It stores quality-80 WebP images in `public/local-media/movies`: posters/thumbnails up to
500px wide and horizontal backdrops up to 1280px. Small images are never upscaled;
aspect ratios are preserved, EXIF and color-profile metadata stripped. No API key or
member session is needed. Existing files are reused on subsequent runs.

`src/data/freshflix/baked-images.json` maps original URLs to baked files. Cards, player
covers and jumbotrons resolve through this manifest; source catalogs and playback links
are not modified. Failed downloads retain their existing external URL and existing
backdrop → poster → thumbnail fallbacks remain. `scripts/movie-image-report.json`
records actual coverage, size and failures. Rerun to retry missing downloads and bake
new releases. Existing series posters and document thumbnails are left untouched.

Include `public/local-media/movies` in any standalone deployment: these are deliberately
bundled local copies, not references to third-party image hosting. Actor headshots,
remote discovery artwork, video streams and YouTube trailers are not part of this bake.