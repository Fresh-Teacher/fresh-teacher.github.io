# Restore repository app

## Static migration and installation follow-up
- [ ] Keep install reminders above bottom navigation and move Library installation above WhatsApp
- [ ] Verify installed-state hiding and phone/desktop placement
- [ ] Check missing FreshFlix static entry pages and empty series-stream behavior

## External media cleanup
- [x] Verify all local media exists in the external Assets repository
- [x] Redirect all app media references while preserving bundled movie and series JSON (all six catalog hashes unchanged)
- [x] Verify actual remote logos, thumbnails, library images, fonts and the curious-cat GIF (phone/desktop; no local-media requests after deletion)
- [x] Remove verified local media and offline scraping caches, run regression tests and commit (12,242 identical remote files; 460 tests passed, 4 skipped; 13 export tests passed)

## FreshFlix remaining performance fixes
- [x] Bound the series grid to 30 cards per page and keep full-catalog filtering usable
- [x] Stop cold movie and TV visits fetching homepage shelves; reuse cached recommendations only
- [x] Synchronize generated category paths and verify real local-detail thumbnail fallbacks
- [x] Run regression tests and verify real browsing on phone and desktop (455 passed, 4 skipped; no browser errors; real network savings and full stream playback remain unmeasured)

## FreshFlix mobile data savings
- [x] Defer extra homepage fetching and progressively mount shelves
- [x] Cap TMDB card artwork at w185/w342
- [x] Load playback library on watch intent only
- [x] Disable route prefetching, including series/shelf links
- [x] Make FreshFlix web fonts nonblocking with system fallbacks
- [x] Keep local search immediate; debounce remote search 400ms with a two-character minimum
- [x] Replace movie/series backdrop blur with overlays
- [x] Run regression tests and verify browsing, search and playback intent on phone and desktop (no published visitor vitals available; real movie player downloads only after Play)

## Local movie artwork
- [x] Create and test resumable WebP baking for both movie catalogs
- [x] Download all available posters, horizontal backdrops and thumbnails; report failures (10,632 saved, 10 unavailable sources retain existing links)
- [x] Prefer baked images on cards, jumbotrons and player covers; preserve fallback behavior
- [x] Verify local-image rendering on desktop and phone and commit the work (60 frontend tests and 5 baker tests passed; external image servers blocked during cover verification)

## Local movie metadata enrichment
- [ ] Add resumable Mobifliks baseline scraping and conservative TMDB matching
- [ ] Enrich both bundled movie catalogs and report source gaps honestly
- [ ] Load catalog cards/details locally without runtime metadata lookups
- [ ] Test fallback, matching, identity preservation, and verify a real movie page

- [x] Inspect source routes, assets, services, and data
- [x] Restore application source and bundled media without repository metadata
- [x] Preserve target platform configuration and required dependencies
- [x] Restore and verify the public TMDB movie-data endpoint
- [x] Run focused tests and inspect the restored app on desktop and phone
- [x] Request the existing TMDB API key securely for live-provider verification

## Mobifliks recovery (Dec 2026)
- [x] Series: 917 of 1,041 series refreshed, 1,106 seasons verified (155 seasons still unverified)
- [x] Luganda movies + cartoons: added 92 releases via verified file-name matching
- [ ] Remaining Luganda/cartoon recovery: previous member scan cancelled; unresolved rows need further source checks
- [x] English recovery: imported 95 unique titles from 99 verified cached rows; unchecked/problematic titles excluded

## Catalog visibility and search separation
- [x] Publish verified English cache entries into the bundled catalog
- [x] Add non-translated movies to category navigation
- [x] Separate local series and TMDB trailers in search filters and groups
- [x] Verify catalog, category browsing, search and correct English playback selection (live source timed out; actual playback not confirmed)

## Player notices
- [x] Delay slow-connection recovery to 20 seconds without stopping playback
- [x] Place slow-connection, unavailable and playback-error notices inside the video frame
- [x] Verify retry, cancel and request actions on desktop and phone (44 tests passed; stalled and unavailable movie flows verified in the browser)
